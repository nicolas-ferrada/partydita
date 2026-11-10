// What a player asks the room about its audience, and how it went. From the audience's card: a
// seat, taken where the audience takes them, or asked for with a raised hand where the host picks;
// the hand lowered again; and the host's invitation, taken or turned down. From a member's "Leave"
// dialog: moving to the audience. One ask at a time, so that a second press while one is on its way
// sends nothing twice. The room decides: a refusal says why from its code, and an ask with no
// answer may be sent again, which the room never does twice. A seat the room refuses because the
// host picks, as from a view a moment late, raises the hand instead.
import type { ActionOutcome, MessageKey } from '@partydita/core';
import {
	acceptInvite,
	declineInvite,
	moveToAudience,
	raiseHand,
	takeSeat,
	type Action,
} from '@partydita/protocol';

/** What's said of the last ask that didn't go through, until the next one goes. */
export type AskNote<Text> =
	/** The room refused it, and why. */
	| { readonly kind: 'refused'; readonly text: Text }
	/** No answer: the room may have done it or not. Trying again sends it again. */
	| { readonly kind: 'unanswered' };

/** A snapshot, replaced whole by the next one. */
export interface AskState<Text> {
	/** An ask is on its way. */
	readonly sending: boolean;
	readonly note: AskNote<Text> | undefined;
}

/** Sends an action in the room, and settles with how it went. */
type Act = (action: Action<string>) => Promise<ActionOutcome>;

interface Asker<Text> {
	/** A store's subscribe: calls `run` with the state now and on every change. */
	subscribe(run: (state: AskState<Text>) => void): () => void;
	readonly state: AskState<Text>;
	/** Sends `action`, unless an ask is on its way. */
	send(action: Action<string>): void;
	/** Sends the last ask again, with the same id, while what's said of it is that it got no answer. */
	retry(): void;
}

interface AskerOptions<Text> {
	readonly act: Act;
	readonly refusalOf: (code: string) => Text;
	/** What to send in place of an ask the room refused with `code`, if anything. */
	readonly instead?: (code: string) => Action<string> | undefined;
	/** The room did what was asked. */
	readonly onDone?: () => void;
}

const IDLE = { sending: false, note: undefined } as const;

function createAsker<Text>({
	act,
	refusalOf,
	instead = () => undefined,
	onDone = () => {},
}: AskerOptions<Text>): Asker<Text> {
	let state: AskState<Text> = IDLE;
	const runs = new Set<(state: AskState<Text>) => void>();
	// What trying again sends, while what's said is that the last ask got no answer.
	let again: (() => Promise<ActionOutcome>) | undefined;

	const set = (next: AskState<Text>): void => {
		state = next;
		for (const run of [...runs]) run(state);
	};

	const go = async (sending: () => Promise<ActionOutcome>): Promise<void> => {
		again = undefined;
		set({ sending: true, note: undefined });
		const outcome = await sending();
		if (outcome.ok) {
			set(IDLE);
			onDone();
			return;
		}
		if (outcome.why === 'refused') {
			const next = instead(outcome.code);
			if (next !== undefined) return go(() => act(next));
			set({ sending: false, note: { kind: 'refused', text: refusalOf(outcome.code) } });
			return;
		}
		again = outcome.retry;
		set({ sending: false, note: { kind: 'unanswered' } });
	};

	return {
		subscribe(run) {
			// Its own entry, so that subscribing the same function twice ends only one of them.
			const entry = (value: AskState<Text>): void => run(value);
			runs.add(entry);
			entry(state);
			return () => {
				runs.delete(entry);
			};
		},
		get state() {
			return state;
		},
		send(action) {
			if (!state.sending) void go(() => act(action));
		},
		retry() {
			const last = again;
			if (last !== undefined && !state.sending) void go(last);
		},
	};
}

/** Why the room refused what the audience's card asked, as the card says it. */
export type AudienceRefusal = Extract<
	MessageKey,
	| 'inAudience.noInvite'
	| 'inAudience.gameRunning'
	| 'inAudience.noSeat'
	| 'inAudience.blocked'
	| 'failure.wait'
	| 'failure.unexpected'
>;

/**
 * What the room's codes say. `host_picks` says nothing: the hand goes up instead. Any other, as a
 * code this app doesn't know, is unexpected.
 */
const AUDIENCE_REFUSALS: Readonly<Record<string, AudienceRefusal>> = {
	no_invite: 'inAudience.noInvite',
	game_running: 'inAudience.gameRunning',
	no_seat: 'inAudience.noSeat',
	kicked: 'inAudience.blocked',
	rate_limited: 'failure.wait',
};

export function audienceRefusalOf(code: string): AudienceRefusal {
	// Only its own keys: a `constructor` code mustn't find Object's.
	return Object.prototype.hasOwnProperty.call(AUDIENCE_REFUSALS, code)
		? (AUDIENCE_REFUSALS[code] ?? 'failure.unexpected')
		: 'failure.unexpected';
}

/** What the audience's card asks the room. */
export interface AudienceAsks {
	/** A store's subscribe: calls `run` with the state now and on every change. */
	subscribe(run: (state: AskState<AudienceRefusal>) => void): () => void;
	readonly state: AskState<AudienceRefusal>;
	/** "Move to the players": takes a free seat, or raises the hand, as the card says to. */
	play(how: 'take' | 'raise'): void;
	/** "Cancel": lowers the hand. */
	lower(): void;
	/** "Play": takes the seat the host offered. */
	accept(): void;
	/** "No, thanks": turns the host's offer down. */
	decline(): void;
	/** "Try again": sends the last ask again, with the same id. */
	retry(): void;
}

export function createAudienceAsks(act: Act): AudienceAsks {
	const asker = createAsker({
		act,
		refusalOf: audienceRefusalOf,
		instead: (code) => (code === 'host_picks' ? raiseHand(true) : undefined),
	});
	return {
		subscribe: asker.subscribe,
		get state() {
			return asker.state;
		},
		play: (how) => asker.send(how === 'take' ? takeSeat() : raiseHand(true)),
		lower: () => asker.send(raiseHand(false)),
		accept: () => asker.send(acceptInvite()),
		decline: () => asker.send(declineInvite()),
		retry: asker.retry,
	};
}

/** Why the room refused moving to its audience: none it documents, so only too many asks. */
export type MoveRefusal = Extract<MessageKey, 'failure.wait' | 'failure.unexpected'>;

const moveRefusalOf = (code: string): MoveRefusal =>
	code === 'rate_limited' ? 'failure.wait' : 'failure.unexpected';

/** "Watch from the audience", in a member's "Leave" dialog. */
export interface MoveToAudience {
	/** A store's subscribe: calls `run` with the state now and on every change. */
	subscribe(run: (state: AskState<MoveRefusal>) => void): () => void;
	readonly state: AskState<MoveRefusal>;
	/** Gives up the player's seat for the room's audience. */
	move(): void;
	/** "Try again": sends it again, with the same id. */
	retry(): void;
}

export interface MoveToAudienceOptions {
	readonly act: Act;
	/** The room moved the player: its next `welcome` puts them in the audience. */
	readonly onMoved: () => void;
}

export function createMoveToAudience({ act, onMoved }: MoveToAudienceOptions): MoveToAudience {
	const asker = createAsker({ act, refusalOf: moveRefusalOf, onDone: onMoved });
	return {
		subscribe: asker.subscribe,
		get state() {
			return asker.state;
		},
		move: () => asker.send(moveToAudience()),
		retry: asker.retry,
	};
}
