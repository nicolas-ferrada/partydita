// The offer of a public room to a player alone in the Activity's room. Once nobody else has had the
// Activity open, nor been in its room, for a while, or at once at a pause the player came to on
// their own, as the Daily Trivia's end, a card asks whether they'd play with people while their
// friends arrive, naming the nickname they'd play under: Discord asks that a Discord name show to
// people from other servers only once the player confirms, and going is that confirmation. The
// card goes as soon as anyone arrives, and never shows while a game runs or where the platform
// can't tell who has the Activity open. "Go to a public room" looks for one while the player stays,
// and moves them there, or says on the card why not; its close puts it away for this stay in the
// room. Coming back is the way back's (callReturn.ts), and Leave's.
import type {
	ActivityPeople,
	Capability,
	RoomConnection,
	RoomConnectionState,
	Timers,
} from '@partydita/core';
import type { Readable } from '@partydita/game-kit';
import { followStay } from './followStay';
import { createStore } from './gameHost/store';
import type { Step } from './maintenance';
import { isMember } from './roomMembers';
import { othersHere, type RoomFailure, type Rooms } from './rooms';

/**
 * How long the player is alone before the offer shows: the friends of someone who opens the
 * Activity first come within seconds, and the offer would only take them away from them.
 */
export const ALONE_MS = 20_000;

/** Where the offer stands: a snapshot, replaced whole by the next one. */
export type OfferState =
	/** Not offered: the player isn't alone yet, or not for long enough, or put it away. */
	| { readonly kind: 'hidden' }
	/** The card, with "Go to a public room". */
	| { readonly kind: 'shown' }
	/** A public room on its way, while the player stays. */
	| { readonly kind: 'finding' }
	/** Why no public room came, on the card, which offers going again. */
	| { readonly kind: 'failed'; readonly failure: RoomFailure };

export interface PublicOffer extends Readable<OfferState> {
	/**
	 * "Go to a public room": looks for one while the player stays, and takes them there, or says on
	 * the card why not. Only where the card shows. Never rejects.
	 */
	go(): Promise<void>;
	/** The card's close: puts it away for this stay in the room. */
	close(): void;
	/**
	 * Shows the card at once, rather than once the player has been alone for a while, where it would
	 * show then: at a pause the player came to on their own, as the Daily Trivia's end, with nobody
	 * else to wait for.
	 */
	showNow(): void;
}

export interface PublicOfferOptions {
	readonly rooms: Pick<Rooms, 'subscribe' | 'state' | 'findPublic' | 'move'>;
	/** How many have the Activity open, where the platform tells it. */
	readonly people: Capability<ActivityPeople>;
	readonly timers: Timers;
	/** A look for a public room met the server's maintenance: its screen's "Try again" runs `step`. */
	readonly onMaintenance: (step: Step) => void;
}

const HIDDEN: OfferState = { kind: 'hidden' };
const SHOWN: OfferState = { kind: 'shown' };
const FINDING: OfferState = { kind: 'finding' };

/**
 * Whether the player is alone in the room, as its connection says it: in it and one of its members,
 * with no game running, and nobody else in it (`othersHere`, so bots and those away aside).
 */
export function aloneInRoom(state: RoomConnectionState | undefined): boolean {
	if (state?.phase !== 'in') return false;
	const { room } = state;
	return isMember(room) && room.view.game === null && !othersHere(room);
}

/**
 * Whether the player is alone in the room (`aloneInRoom`) and in the Activity, as `people` have it
 * open, the player among them. Never where the platform hasn't said how many.
 */
export function aloneIn(
	state: RoomConnectionState | undefined,
	people: number | undefined,
): boolean {
	return people !== undefined && people <= 1 && aloneInRoom(state);
}

/** For as long as the page lives. Where the platform can't tell who has the Activity open, never. */
export function createPublicOffer({
	rooms,
	people,
	timers,
	onMaintenance,
}: PublicOfferOptions): PublicOffer {
	const offer = createStore<OfferState>(HIDDEN);
	let count: number | undefined;
	// The stay in the Activity's room the offer waits in, and where it stands.
	let stay: RoomConnection | undefined;
	let stayState: RoomConnectionState | undefined;
	let closed = false;
	let clock: number | undefined;
	// Each stay gets the next number: what a look started in an older one finds is dropped.
	let generation = 0;

	const stopClock = (): void => {
		if (clock !== undefined) timers.clearTimeout(clock);
		clock = undefined;
	};

	/** Shows, hides or waits, as the player is alone or not. A look on its way stays. */
	const see = (): void => {
		if (offer.state.kind === 'finding') return;
		if (closed || !aloneIn(stayState, count)) {
			stopClock();
			offer.set(HIDDEN);
			return;
		}
		if (offer.state.kind !== 'hidden' || clock !== undefined) return;
		clock = timers.setTimeout(() => {
			clock = undefined;
			offer.set(SHOWN);
		}, ALONE_MS);
	};

	if (people.available) {
		people.follow((now) => {
			count = now;
			see();
		});
		followStay(rooms, (state, connection) => {
			const inActivity = rooms.state.kind === 'room' && rooms.state.way === 'activity';
			const next = inActivity ? connection : undefined;
			if (next !== stay) {
				stay = next;
				closed = false;
				generation += 1;
				stopClock();
				offer.set(HIDDEN);
			}
			stayState = next === undefined ? undefined : state;
			see();
		});
	}

	const publicOffer: PublicOffer = {
		subscribe: (run) => offer.subscribe(run),
		get state() {
			return offer.state;
		},
		async go() {
			const { kind } = offer.state;
			if (kind !== 'shown' && kind !== 'failed') return;
			const mine = generation;
			offer.set(FINDING);
			const found = await rooms.findPublic();
			if (mine !== generation) return;
			if ('room' in found) {
				offer.set(HIDDEN);
				rooms.move(found.room, 'public');
				return;
			}
			// The player's suspension shows its own screen, instead of the room and its card.
			if ('suspended' in found) {
				offer.set(HIDDEN);
				return;
			}
			if ('maintenance' in found) {
				offer.set(SHOWN);
				// Looked for again only where the player is still where they asked.
				onMaintenance(() => (mine === generation ? publicOffer.go() : undefined));
			} else {
				offer.set({ kind: 'failed', failure: found.failure });
			}
			// Someone may have arrived while it looked: the card goes then.
			see();
		},
		close() {
			if (offer.state.kind === 'hidden' || offer.state.kind === 'finding') return;
			closed = true;
			see();
		},
		showNow() {
			if (offer.state.kind !== 'hidden' || closed || !aloneIn(stayState, count)) return;
			stopClock();
			offer.set(SHOWN);
		},
	};
	return publicOffer;
}
