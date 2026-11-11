// The room's invitations to the community, as the production client's lobby shows them: one card
// at a time, the night's first, when the room's last game closed the night, as the night's awards
// do, then the one for a room that waits for players. Each shows in one room per page at most, the
// first it showed in, and its close or its use hides it for good on the device, remembered through
// the platform's storage. A member's alone: never in the room's audience.
import type { Platform, RoomSnapshot } from '@partydita/core';
import { gameEntry, type GameRegistry } from './gameHost/registry';
import { isMember } from './roomMembers';
import { waitsForPlayers } from './waitingForPlayers';

/** The cards, in the order they come first when both are due. */
export const COMMUNITY_CARDS = ['night', 'waiting'] as const;

export type CommunityCard = (typeof COMMUNITY_CARDS)[number];

/** Which cards are closed for good, and the room each showed in first since the page loaded. */
export interface CardsState {
	readonly closed: ReadonlySet<CommunityCard>;
	readonly shownIn: ReadonlyMap<CommunityCard, string>;
}

export interface CommunityCards {
	/** A store's subscribe: calls `run` with the cards' state, now and on every change. */
	subscribe(run: (state: CardsState) => void): () => void;
	/** Notes that `card` shows in the room `roomId`, the only one it shows in from now on. */
	shown(card: CommunityCard, roomId: string): void;
	/** Hides `card` for good, and remembers it on the device. */
	close(card: CommunityCard): void;
}

/** The preference that keeps the cards closed for good, by id, joined by commas. */
export const CLOSED_CARDS_KEY = 'community.closed';
const SEPARATOR = ',';

// The production client's names for the same cards, as it kept them closed on the device.
const PREVIOUS_NAMES: ReadonlyMap<string, CommunityCard> = new Map([
	['night', 'night'],
	['lfg', 'waiting'],
]);

/** Where the device can't keep them, they're closed for as long as the page, and nothing breaks. */
export function createCommunityCards(storage: Platform['storage']): CommunityCards {
	let state: CardsState = {
		closed: new Set(readClosed(storage.available ? storage.get(CLOSED_CARDS_KEY) : undefined)),
		shownIn: new Map(),
	};
	const runs = new Set<(state: CardsState) => void>();
	const change = (next: CardsState): void => {
		state = next;
		for (const run of [...runs]) run(state);
	};
	return {
		subscribe(run) {
			// Its own entry, so that subscribing the same function twice ends only one of them.
			const entry = (value: CardsState): void => run(value);
			runs.add(entry);
			entry(state);
			return () => {
				runs.delete(entry);
			};
		},
		shown(card, roomId) {
			if (state.shownIn.has(card)) return;
			change({ ...state, shownIn: new Map([...state.shownIn, [card, roomId]]) });
		},
		close(card) {
			if (state.closed.has(card)) return;
			const closed = new Set([...state.closed, card]);
			if (storage.available) storage.set(CLOSED_CARDS_KEY, [...closed].sort().join(SEPARATOR));
			change({ ...state, closed });
		},
	};
}

/** The cards a saved value keeps closed, leaving out any this app doesn't know. */
function readClosed(saved: string | undefined): CommunityCard[] {
	const known: readonly string[] = COMMUNITY_CARDS;
	return (saved ?? '').split(SEPARATOR).filter((id): id is CommunityCard => known.includes(id));
}

/**
 * The cards whose moment came in `room`, in the order they come first: none to someone in its
 * audience, nor while a game runs, and the night's after a game its registry line marks as closing
 * the night.
 */
export function dueCards(room: RoomSnapshot, games: GameRegistry): readonly CommunityCard[] {
	const { view } = room;
	if (!isMember(room) || view.game !== null) return [];
	const due: CommunityCard[] = [];
	const last = view.lastResult && gameEntry(games, view.lastResult.gameId);
	if (last?.closesNight === true) due.push('night');
	if (waitsForPlayers(room)) due.push('waiting');
	return due;
}

/**
 * The card that shows in the room `roomId`, of those `due` there: the first never closed on the
 * device that showed in no other room since the page loaded.
 */
export function cardToShow(
	due: readonly CommunityCard[],
	roomId: string,
	{ closed, shownIn }: CardsState,
): CommunityCard | undefined {
	return due.find((card) => !closed.has(card) && (shownIn.get(card) ?? roomId) === roomId);
}

/**
 * What the previous client's closed cards are kept as here, from its names for them, or nothing
 * where it closed none this app knows.
 */
export function carriedClosed(previous: readonly string[]): string | undefined {
	const cards = [...new Set(previous.flatMap((name) => PREVIOUS_NAMES.get(name) ?? []))].sort();
	return cards.length > 0 ? cards.join(SEPARATOR) : undefined;
}
