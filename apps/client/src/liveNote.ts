// The notice that the room is live, to a member already in it as it goes live, or coming back into
// it while it is, where no door told them: who streams, so that they know what they write may show
// on the stream. Never to the player who streams there, nor after the door, and once each time the
// room goes live: "Got it" puts it away until the room stops being live and goes live again. It
// follows one stay at a time, and each stay starts afresh.
import type { RoomConnectionState, Translate } from '@partydita/core';
import { namesList } from '@partydita/game-kit/names';
import { followStay } from './followStay';
import { isMember } from './roomMembers';
import type { Rooms } from './rooms';

export interface LiveNote {
	/**
	 * A store's subscribe: calls `run` with who streams while the notice shows, by the names the
	 * room's view gives them, or undefined while it doesn't, now and on every change.
	 */
	subscribe(run: (names: readonly string[] | undefined) => void): () => void;
	readonly names: readonly string[] | undefined;
	/** "Got it": puts it away until the room goes live again. */
	dismiss(): void;
}

/** What the notice knows of the stay. */
interface Known {
	/**
	 * The player knows the room is live this time: the door told them, they stream there, or the
	 * notice showed.
	 */
	readonly told: boolean;
	/** Who streams, while the notice shows. */
	readonly names?: readonly string[];
}

const UNTOLD: Known = { told: false };

/** What the notice knows once the stay comes to `now`. */
function knownAfter(known: Known, now: RoomConnectionState): Known {
	// The door says who streams, and asks first.
	if (now.phase === 'door') return { told: true };
	// The stay is over: the notice goes with it.
	if (now.phase === 'out') return { told: known.told };
	// Opening the room, the first time or again: as it was, until the room says.
	if (now.phase !== 'in') return known;
	const { room } = now;
	const streamers = room.view.players.filter((player) => player.live === true);
	if (streamers.length === 0) return UNTOLD;
	// One in the audience is no member: the door told them. One who streams knows.
	if (!isMember(room)) return { told: known.told };
	if (streamers.some((player) => player.id === room.you)) return { told: true };
	// Shown, it names whoever streams now; put away, it stays away.
	if (known.told && known.names === undefined) return known;
	return { told: true, names: streamers.map((player) => player.name) };
}

const sameNames = (a: readonly string[] | undefined, b: readonly string[] | undefined) =>
	a === b ||
	(a !== undefined &&
		b !== undefined &&
		a.length === b.length &&
		a.every((name, index) => name === b[index]));

/** For as long as the page lives. */
export function createLiveNote(rooms: Pick<Rooms, 'subscribe'>): LiveNote {
	let known = UNTOLD;
	let stay: unknown;
	const runs = new Set<(names: readonly string[] | undefined) => void>();

	const set = (next: Known): void => {
		const before = known.names;
		known = next;
		if (sameNames(before, next.names)) {
			// The same names: keep the array the subscribers already have.
			known = { ...next, ...(before === undefined ? {} : { names: before }) };
			return;
		}
		for (const run of [...runs]) run(known.names);
	};

	followStay(rooms, (state, connection) => {
		const fresh = connection !== stay;
		stay = connection;
		set(knownAfter(fresh ? UNTOLD : known, state ?? { phase: 'connecting' }));
	});

	return {
		subscribe(run) {
			// Its own entry, so that subscribing the same function twice ends only one of them.
			const entry = (names: readonly string[] | undefined): void => run(names);
			runs.add(entry);
			entry(known.names);
			return () => {
				runs.delete(entry);
			};
		},
		get names() {
			return known.names;
		},
		dismiss() {
			set({ told: true });
		},
	};
}

/** What the notice says: who streams, one or several, joined as a sentence lists them. */
export function liveNoteText(t: Translate, names: readonly string[]): string {
	return t(names.length === 1 ? 'live.noticeOne' : 'live.noticeMany', {
		names: namesList(names, t('live.noticeAnd')),
	});
}
