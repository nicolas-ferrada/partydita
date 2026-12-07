import type { LobbySnapshot } from '@partydita/game-kit';
import {
	TWENTY_ONE_DECIDE_SECONDS,
	TWENTY_ONE_PRESETS,
	type TwentyOneOptions,
} from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import {
	changeTwentyOne,
	DECIDE_CHOICES,
	HAND_CHOICES,
	holdsTwentyOne,
	PACE_MINUTES,
	paceOf,
	setPace,
	TWENTY_ONE,
	twentyOneOptionsOf,
} from './options';

/** 21's options as the room holds them, defaults filled in: the normal pace. */
const HELD: TwentyOneOptions = { hands: 10, decideSec: 20, doubleLast: true };

/** The room's lobby, holding 21 with `HELD` unless told otherwise. */
function lobby(selected: LobbySnapshot['selected'] = { id: TWENTY_ONE, options: HELD }) {
	return {
		selected,
		contentLocale: 'es',
		contentLocales: ['es', 'en'],
		mayStart: false,
		members: [],
		bots: null,
	} satisfies LobbySnapshot;
}

const holding = (options: Partial<TwentyOneOptions>) =>
	lobby({ id: TWENTY_ONE, options: { ...HELD, ...options } });

const IMPOSTOR = lobby({ id: 'impostor', options: {} });

describe('21’s options', () => {
	it('are as the room holds them', () => {
		expect(twentyOneOptionsOf(lobby())).toEqual(HELD);
	});

	it('are none while the room holds another game, or none', () => {
		expect(twentyOneOptionsOf(IMPOSTOR)).toBeUndefined();
		expect(twentyOneOptionsOf(lobby(null))).toBeUndefined();
	});

	it('are none when they’re off the API’s shape', () => {
		expect(twentyOneOptionsOf(holding({ doubleLast: 'yes' as never }))).toBeUndefined();
		expect(twentyOneOptionsOf(holding({ hands: '10' as never }))).toBeUndefined();
	});
});

describe('what the advanced options offer', () => {
	it('is the hands of the presets, from fewest to most, as the production client’s lobby', () => {
		expect(HAND_CHOICES).toEqual([5, 10, 15]);
		expect(HAND_CHOICES).toEqual(
			Object.values(TWENTY_ONE_PRESETS)
				.map(({ hands }) => hands)
				.sort((a, b) => a - b),
		);
	});

	it('is every time to decide the API takes', () => {
		expect(DECIDE_CHOICES).toBe(TWENTY_ONE_DECIDE_SECONDS);
		expect(DECIDE_CHOICES).toEqual([10, 15, 20, 30]);
	});

	it('is only what the server takes: each choice goes out as offered', () => {
		for (const hands of HAND_CHOICES)
			expect(changeTwentyOne(lobby(), { hands }), `${hands}`).not.toBeNull();
		for (const decideSec of DECIDE_CHOICES)
			expect(changeTwentyOne(lobby(), { decideSec }), `${decideSec}`).not.toBeNull();
	});
});

describe('whether the room holds a change already', () => {
	it('is so when it holds 21 with every option the change names', () => {
		expect(holdsTwentyOne(lobby(), { hands: 10, doubleLast: true })).toBe(true);
		expect(holdsTwentyOne(lobby(), { hands: 5 })).toBe(false);
		expect(holdsTwentyOne(lobby(), { doubleLast: false })).toBe(false);
	});

	it('isn’t so while it holds another game, or none', () => {
		expect(holdsTwentyOne(IMPOSTOR, { hands: 10 })).toBe(false);
		expect(holdsTwentyOne(lobby(null), { hands: 10 })).toBe(false);
	});
});

describe('a change of options', () => {
	it('goes out whole, with the change over what the room holds', () => {
		const held = holding({ hands: 15, doubleLast: false });
		expect(changeTwentyOne(held, { decideSec: 30 })?.payload).toEqual({
			gameId: TWENTY_ONE,
			options: { hands: 15, decideSec: 30, doubleLast: false },
		});
		expect(changeTwentyOne(lobby(), { doubleLast: false })?.payload).toEqual({
			gameId: TWENTY_ONE,
			options: { ...HELD, doubleLast: false },
		});
	});

	it('picks 21 with the change alone while the room holds another game', () => {
		expect(changeTwentyOne(IMPOSTOR, { hands: 15 })?.payload).toEqual({
			gameId: TWENTY_ONE,
			options: { hands: 15 },
		});
	});

	it('goes nowhere when it’s out of the range the server takes', () => {
		expect(changeTwentyOne(lobby(), { hands: 16 })).toBeNull();
		expect(changeTwentyOne(lobby(), { hands: 0 })).toBeNull();
		expect(changeTwentyOne(lobby(), { decideSec: 25 })).toBeNull();
	});
});

describe('a pace', () => {
	it('sends all three options, the double last hand included', () => {
		for (const pace of ['quick', 'normal', 'long'] as const) {
			const custom = holding({ hands: 1, decideSec: 10, doubleLast: false });
			expect(setPace(custom, pace)?.payload, pace).toEqual({
				gameId: TWENTY_ONE,
				options: TWENTY_ONE_PRESETS[pace],
			});
		}
	});

	it('picks 21 at that pace while the room holds another game', () => {
		expect(setPace(IMPOSTOR, 'quick')?.payload).toEqual({
			gameId: TWENTY_ONE,
			options: { hands: 5, decideSec: 15, doubleLast: true },
		});
	});

	it('is the one all three options of which the room holds', () => {
		expect(paceOf(HELD)).toBe('normal');
		expect(paceOf({ ...HELD, hands: 5, decideSec: 15 })).toBe('quick');
		// 15 hands with the rest normal is the long pace, as the production client tells it.
		expect(paceOf({ ...HELD, hands: 15 })).toBe('long');
	});

	it('is none, "Custom", when the room’s options match none', () => {
		expect(paceOf({ ...HELD, hands: 5 })).toBeNull();
		expect(paceOf({ ...HELD, decideSec: 30 })).toBeNull();
		expect(paceOf({ ...HELD, doubleLast: false })).toBeNull();
		// A Zapping's round of one hand.
		expect(paceOf({ hands: 1, decideSec: 15, doubleLast: false })).toBeNull();
	});

	it('plays about 2, 4 and 6 minutes, as the production client says', () => {
		expect(PACE_MINUTES).toEqual({ quick: 2, normal: 4, long: 6 });
	});
});
