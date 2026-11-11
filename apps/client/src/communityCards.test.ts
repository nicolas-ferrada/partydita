import { UNAVAILABLE, type PreferenceStorage, type RoomSnapshot } from '@partydita/core';
import type { RoomPlayer, RoomView } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import {
	carriedClosed,
	cardToShow,
	CLOSED_CARDS_KEY,
	createCommunityCards,
	dueCards,
	type CardsState,
} from './communityCards';
import { GAMES } from './gameHost/registry';

/** A device's preferences, in memory. */
function deviceStorage(saved: Record<string, string> = {}) {
	const kept = new Map(Object.entries(saved));
	const storage: PreferenceStorage = {
		get: (key) => kept.get(key),
		set(key, value) {
			kept.set(key, value);
			return true;
		},
	};
	return { storage: { available: true as const, ...storage }, kept };
}

/** The cards' state now. */
function stateOf(cards: ReturnType<typeof createCommunityCards>): CardsState {
	let now: CardsState | undefined;
	cards.subscribe((state) => (now = state))();
	if (now === undefined) throw new Error('no state');
	return now;
}

const person = (id: string): RoomPlayer => ({
	id,
	name: id,
	role: 'player',
	platform: 'web',
	avatar: null,
	character: null,
	level: 1,
});

/** Luna alone in her room's lobby, or with Sol, after `last`, the game that ended last. */
function lobby({ alone = true, last }: { alone?: boolean; last?: string } = {}): RoomSnapshot {
	const players = alone ? [person('luna')] : [person('luna'), person('sol')];
	const view: RoomView = {
		id: 'room-1',
		code: 'QX7P',
		seq: 1,
		step: 0,
		hostId: 'luna',
		contentLocale: 'en',
		players,
		selectedGame: null,
		game: null,
		lastResult: last === undefined ? null : { gameId: last, scores: {}, winners: [], at: 1 },
		session: { played: 0, since: null, awardsFrom: 5 },
		audience: {
			top: [],
			last: null,
			invite: null,
			first: false,
			count: 0,
			hands: [],
			seats: 0,
			hostPicks: false,
		},
		bots: { max: 3, seats: 0, humansOnly: [] },
	};
	return { you: 'luna', seq: 1, view, private: null, online: players.map(({ id }) => id) };
}

describe('dueCards', () => {
	it('is the waiting card while the room waits for players', () => {
		expect(dueCards(lobby(), GAMES)).toEqual(['waiting']);
		expect(dueCards(lobby({ alone: false }), GAMES)).toEqual([]);
	});

	it('is the night’s card after the game that closes the night, before the waiting one', () => {
		expect(dueCards(lobby({ alone: false, last: 'awards' }), GAMES)).toEqual(['night']);
		expect(dueCards(lobby({ last: 'awards' }), GAMES)).toEqual(['night', 'waiting']);
		expect(dueCards(lobby({ alone: false, last: 'quiz' }), GAMES)).toEqual([]);
		expect(dueCards(lobby({ alone: false, last: 'karaoke' }), GAMES)).toEqual([]);
	});

	it('is none to the room’s audience', () => {
		const room = lobby({ last: 'awards' });
		expect(dueCards({ ...room, you: 'zoe', audience: { points: 0 } }, GAMES)).toEqual([]);
	});

	it('is none while a game runs', () => {
		const room = lobby({ last: 'awards' });
		const game = { id: 'quiz', phase: 'question', deadline: null, view: {} };
		expect(dueCards({ ...room, view: { ...room.view, game } }, GAMES)).toEqual([]);
	});
});

describe('cardToShow', () => {
	const fresh: CardsState = { closed: new Set(), shownIn: new Map() };

	it('shows the first card due', () => {
		expect(cardToShow(['night', 'waiting'], 'room-1', fresh)).toBe('night');
		expect(cardToShow(['waiting'], 'room-1', fresh)).toBe('waiting');
		expect(cardToShow([], 'room-1', fresh)).toBeUndefined();
	});

	it('never shows one closed, and shows the next instead', () => {
		const state: CardsState = { ...fresh, closed: new Set(['night']) };
		expect(cardToShow(['night', 'waiting'], 'room-1', state)).toBe('waiting');
		expect(cardToShow(['night'], 'room-1', state)).toBeUndefined();
	});

	it('shows each only in the room it showed in first', () => {
		const state: CardsState = { ...fresh, shownIn: new Map([['waiting', 'room-1']]) };
		expect(cardToShow(['waiting'], 'room-1', state)).toBe('waiting');
		expect(cardToShow(['waiting'], 'room-2', state)).toBeUndefined();
		expect(cardToShow(['night', 'waiting'], 'room-2', state)).toBe('night');
	});
});

describe('createCommunityCards', () => {
	it('keeps a card closed for good on the device, through a reload', () => {
		const { storage, kept } = deviceStorage();
		const cards = createCommunityCards(storage);
		cards.close('waiting');
		expect(stateOf(cards).closed).toEqual(new Set(['waiting']));
		expect(kept.get(CLOSED_CARDS_KEY)).toBe('waiting');
		cards.close('night');
		expect(kept.get(CLOSED_CARDS_KEY)).toBe('night,waiting');
		expect(stateOf(createCommunityCards(storage)).closed).toEqual(new Set(['night', 'waiting']));
	});

	it('reads only the cards it knows from the device', () => {
		const { storage } = deviceStorage({ [CLOSED_CARDS_KEY]: 'waiting,karaoke,,constructor' });
		expect(stateOf(createCommunityCards(storage)).closed).toEqual(new Set(['waiting']));
	});

	it('notes the room each showed in first, once', () => {
		const cards = createCommunityCards(deviceStorage().storage);
		const told: CardsState[] = [];
		cards.subscribe((state) => told.push(state));
		cards.shown('waiting', 'room-1');
		cards.shown('waiting', 'room-2');
		expect(stateOf(cards).shownIn).toEqual(new Map([['waiting', 'room-1']]));
		expect(told).toHaveLength(2);
	});

	it('tells each change, and nothing for one that changes nothing', () => {
		const cards = createCommunityCards(deviceStorage().storage);
		const told: CardsState[] = [];
		const stop = cards.subscribe((state) => told.push(state));
		cards.close('night');
		cards.close('night');
		stop();
		cards.close('waiting');
		expect(told.map(({ closed }) => [...closed])).toEqual([[], ['night']]);
	});

	it('closes them for as long as the page where the device can’t keep them', () => {
		const cards = createCommunityCards(UNAVAILABLE);
		cards.close('waiting');
		expect(stateOf(cards).closed).toEqual(new Set(['waiting']));
	});
});

describe('carriedClosed', () => {
	it('keeps the previous client’s closed cards by this app’s names', () => {
		expect(carriedClosed(['lfg'])).toBe('waiting');
		expect(carriedClosed(['night', 'lfg'])).toBe('night,waiting');
		expect(carriedClosed(['lfg', 'lfg'])).toBe('waiting');
	});

	it('keeps nothing where it closed none this app knows', () => {
		expect(carriedClosed([])).toBeUndefined();
		expect(carriedClosed(['daily', 'constructor'])).toBeUndefined();
	});
});
