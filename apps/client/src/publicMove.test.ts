import { LOCALES, translator, type RoomSnapshot } from '@partydita/core';
import type { RoomMove, RoomPlayer, RoomView } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { moveFor, moveText } from './publicMove';

const LUNA = 'p-5b0f3c2e';
const SOL = 'p-c71d2a90';
const MOVE: RoomMove = { people: 6, until: 1_793_551_010_000, stay: [] };

const player = (id: string, name: string): RoomPlayer => ({
	id,
	name,
	role: 'player',
	platform: 'web',
	avatar: null,
	character: null,
	level: 1,
});

/** A public room's lobby with Luna and Sol, with the move it has, if any, as Luna sees it. */
function room(move?: RoomMove, extra: Partial<RoomSnapshot> = {}): RoomSnapshot {
	const view: RoomView = {
		id: 'a3f9'.repeat(16),
		code: 'KMRT',
		seq: 1,
		step: 0,
		hostId: null,
		public: true,
		...(move ? { move } : {}),
		players: [player(SOL, 'Sol'), player(LUNA, 'Luna')],
		contentLocale: 'en',
		selectedGame: null,
		game: null,
		lastResult: null,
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
	};
	return { you: LUNA, seq: 1, view, private: null, online: [LUNA, SOL], ...extra };
}

describe('the move the player is told of', () => {
	it('is the room’s, while one is on its way that takes them', () => {
		expect(moveFor(room(MOVE))).toEqual(MOVE);
	});

	it('is none without one, out of a room, or once the player chose to stay', () => {
		expect(moveFor(room())).toBeUndefined();
		expect(moveFor(undefined)).toBeUndefined();
		expect(moveFor(room({ ...MOVE, stay: [LUNA] }))).toBeUndefined();
		expect(moveFor(room({ ...MOVE, stay: [SOL] }))).toEqual({ ...MOVE, stay: [SOL] });
	});

	it('is none to the room’s audience, which a move leaves where it is', () => {
		expect(moveFor(room(MOVE, { you: 'p-zoe', audience: { points: 3 } }))).toBeUndefined();
	});
});

describe('what the notice says', () => {
	it.each(LOCALES)('says how many are in the other room, one or more, in %s', (locale) => {
		const t = translator(locale);
		expect(moveText(t, 6)).toBe(t('room.publicMove', { count: 6 }));
		expect(moveText(t, 1)).toBe(t('room.publicMoveOne'));
	});
});
