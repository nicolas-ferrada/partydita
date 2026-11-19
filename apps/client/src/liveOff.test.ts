import { LOCALES, translator, type RoomSnapshot } from '@partydita/core';
import type { GameState, RoomAudience, RoomPlayer, RoomView } from '@partydita/protocol';
import { describe, expect, it, vi } from 'vitest';
import { liveOffWarning, liveOffWords, turnStreamerMode, type LiveOffWarning } from './liveOff';

const LUNA = 'p-5b0f3c2e';
const SOL = 'p-c71d2a90';

const player = (id: string, name: string, live: boolean): RoomPlayer => ({
	id,
	name,
	role: 'player',
	platform: 'web',
	avatar: null,
	character: null,
	level: 1,
	...(live ? { live: true } : {}),
});

/** The audience of a view that doesn't say whether its door closes with the stream. */
const UNSAID: RoomAudience = {
	top: [],
	last: null,
	invite: null,
	first: true,
	count: 3,
	hands: [],
	seats: 5,
	hostPicks: true,
};

const AUDIENCE: RoomAudience = { ...UNSAID, closesWithStream: true };

const RUNNING: GameState = { id: 'quiz', phase: 'question', deadline: null, view: {} };

/**
 * Sol's room as Luna sees it, Luna streaming in it, with its audience changed by `audience`: Sol
 * streams too where `alsoLive` says so.
 */
function room(
	audience: Partial<RoomAudience> = {},
	{ alsoLive = false, game = null as GameState | null } = {},
): RoomSnapshot {
	const view: RoomView = {
		id: 'room-8c1f2e',
		code: 'QX7P',
		seq: 4,
		step: 0,
		hostId: SOL,
		players: [player(SOL, 'Sol', alsoLive), player(LUNA, 'Luna', true)],
		contentLocale: 'en',
		selectedGame: null,
		game,
		lastResult: null,
		session: { played: 0, since: null, awardsFrom: 5 },
		audience: { ...AUDIENCE, ...audience },
	};
	return { you: LUNA, seq: 4, view, private: null, online: [SOL, LUNA] };
}

describe('whether turning streamer mode off asks first', () => {
	it('asks the room’s last streamer, with the door closing with the stream and someone watching', () => {
		expect(liveOffWarning(room())).toEqual({ count: 3, seats: 5, midGame: false });
	});

	it('says a game runs, for whoever comes in as it ends', () => {
		expect(liveOffWarning(room({}, { game: RUNNING }))?.midGame).toBe(true);
	});

	it('doesn’t ask out of a room, nor in its audience', () => {
		expect(liveOffWarning(undefined)).toBeUndefined();
		expect(liveOffWarning({ ...room(), audience: { points: 0 } })).toBeUndefined();
	});

	it('doesn’t ask while someone else streams there too', () => {
		expect(liveOffWarning(room({}, { alsoLive: true }))).toBeUndefined();
	});

	it('doesn’t ask one the view doesn’t show streaming', () => {
		const notLive = room();
		const players = notLive.view.players.map((one) => player(one.id, one.name, false));
		expect(liveOffWarning({ ...notLive, view: { ...notLive.view, players } })).toBeUndefined();
	});

	it('doesn’t ask where the door that’s on is the host’s own, or there’s none', () => {
		expect(liveOffWarning(room({ closesWithStream: false }))).toBeUndefined();
		expect(liveOffWarning(room({ first: false, closesWithStream: false }))).toBeUndefined();
	});

	it('doesn’t ask where the view doesn’t say whether the door closes with the stream', () => {
		const missing = room();
		const view = { ...missing.view, audience: UNSAID };
		expect(liveOffWarning({ ...missing, view })).toBeUndefined();
	});

	it('doesn’t ask with nobody watching', () => {
		expect(liveOffWarning(room({ count: 0 }))).toBeUndefined();
	});
});

describe('what the question says', () => {
	const warn = (count: number, seats: number, midGame = false): LiveOffWarning => ({
		count,
		seats,
		midGame,
	});

	it.each(LOCALES)('says they all come in where they all fit, in %s', (locale) => {
		const t = translator(locale);
		expect(liveOffWords(t, warn(1, 1))).toBe(t('liveOff.allFitOne'));
		expect(liveOffWords(t, warn(1, 9))).toBe(t('liveOff.allFitOne'));
		expect(liveOffWords(t, warn(3, 3))).toBe(t('liveOff.allFit', { count: 3 }));
		expect(liveOffWords(t, warn(3, 9))).toBe(t('liveOff.allFit', { count: 3 }));
	});

	it.each(LOCALES)('says the first ones come in where only some fit, in %s', (locale) => {
		const t = translator(locale);
		expect(liveOffWords(t, warn(4, 2))).toBe(t('liveOff.someFit', { count: 4, seats: 2 }));
		expect(liveOffWords(t, warn(2, 1))).toBe(t('liveOff.someFitOne', { count: 2 }));
	});

	it.each(LOCALES)('says they keep watching in a full room, in %s', (locale) => {
		const t = translator(locale);
		expect(liveOffWords(t, warn(1, 0))).toBe(t('liveOff.noneFitsOne'));
		expect(liveOffWords(t, warn(5, 0))).toBe(t('liveOff.noneFits', { count: 5 }));
	});

	it.each(LOCALES)('adds, during a game, that they come in as it ends, in %s', (locale) => {
		const t = translator(locale);
		const then = t('liveOff.midGame');
		expect(liveOffWords(t, warn(1, 3, true))).toBe(`${t('liveOff.allFitOne')} ${then}`);
		expect(liveOffWords(t, warn(3, 3, true))).toBe(`${t('liveOff.allFit', { count: 3 })} ${then}`);
		expect(liveOffWords(t, warn(4, 2, true))).toBe(
			`${t('liveOff.someFit', { count: 4, seats: 2 })} ${then}`,
		);
		// Nobody comes in, as the game ends or before.
		expect(liveOffWords(t, warn(5, 0, true))).toBe(t('liveOff.noneFits', { count: 5 }));
	});

	it('writes the counts the language’s way', () => {
		const t = translator('en');
		expect(liveOffWords(t, warn(1200, 1200))).toBe(t('liveOff.allFit', { count: 1200 }));
		expect(liveOffWords(t, warn(1200, 1200))).toContain('1,200');
	});
});

describe('turning streamer mode', () => {
	it('turns it on at once', () => {
		const mode = { set: vi.fn() };
		const ask = vi.fn();
		turnStreamerMode(true, room(), mode, ask);
		expect(mode.set).toHaveBeenCalledWith(true);
		expect(ask).not.toHaveBeenCalled();
	});

	it('asks first before turning it off where it ends a stream someone watches', () => {
		const mode = { set: vi.fn() };
		const ask = vi.fn();
		turnStreamerMode(false, room(), mode, ask);
		expect(ask).toHaveBeenCalledOnce();
		expect(mode.set).not.toHaveBeenCalled();
	});

	it('turns it off at once with nobody watching, with the host’s own door, or out of a room', () => {
		for (const now of [room({ count: 0 }), room({ closesWithStream: false }), undefined]) {
			const mode = { set: vi.fn() };
			const ask = vi.fn();
			turnStreamerMode(false, now, mode, ask);
			expect(mode.set).toHaveBeenCalledWith(false);
			expect(ask).not.toHaveBeenCalled();
		}
	});
});
