// A guest's answer on its way: what they tapped shows at once, and goes to the event until it takes
// it or says why not, over again if the connection dropped meanwhile, so that a tap counts whatever
// the signal did.
import { answerEvent, type EventMe, type EventView } from '@partydita/protocol';
import type { EventActOutcome, EventSnapshot } from './connection';

/** What the guest tapped, for which question, and how it went. */
export interface Tap {
	readonly index: number;
	/** Which time the event asked it: a second round has the same questions. */
	readonly opensAt: number | null;
	readonly choice: number;
	/** `late`: it didn't get there in time. */
	readonly state: 'sending' | 'sent' | 'late';
}

/** Whether a tap is for the question the view shows. */
export const isFor = (tap: Tap | null, view: EventView): tap is Tap =>
	tap !== null && tap.index === view.index && tap.opensAt === view.opensAt;

/** The guest's option for the question on screen: what the event has, or else what they tapped. */
export function choiceOf(view: EventView, me: EventMe | null, tap: Tap | null): number | null {
	if (me !== null && me.choice !== null) return me.choice;
	return isFor(tap, view) && tap.state !== 'late' ? tap.choice : null;
}

/** Whether a tap still has to go to the event, now that it stands like this. */
export function mustSend({ status, view, me }: EventSnapshot, tap: Tap | null): tap is Tap {
	return (
		status === 'open' &&
		view !== null &&
		view.phase === 'question' &&
		isFor(tap, view) &&
		tap.state === 'sending' &&
		me?.choice == null
	);
}

type Act = (action: ReturnType<typeof answerEvent>) => Promise<EventActOutcome>;

/** Sends a tap, and says how it stands after: still `sending` where the connection lost it. */
export async function sendTap(tap: Tap, act: Act): Promise<Tap> {
	const outcome = await act(answerEvent(tap.index, tap.choice));
	if (outcome === 'lost') return tap;
	// The event has one already, from a try whose answer was lost: that one counts.
	if (outcome === 'taken' || outcome.refused === 'already_answered')
		return { ...tap, state: 'sent' };
	return { ...tap, state: 'late' };
}

/**
 * What sends a guest's taps: each one once at a time, however often it's asked to, and never held back
 * by an earlier question's, whose answer may still be on its way. `settled` hears how each stands
 * after, always as a tap of its own, so that one the connection lost is sent again.
 */
export function tapSender(act: Act, settled: (sent: Tap, after: Tap) => void): (tap: Tap) => void {
	let going: Tap | null = null;
	return (tap) => {
		if (going === tap) return;
		going = tap;
		void sendTap(tap, act).then((after) => {
			if (going === tap) going = null;
			settled(tap, { ...after });
		});
	};
}
