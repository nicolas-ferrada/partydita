import type { LobbySnapshot } from '@partydita/game-kit';
import {
	DILEMMA_PICK_SECONDS,
	DILEMMA_PRESETS,
	DILEMMA_RANGES,
	type DilemmaOptions,
} from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import {
	changeDilemma,
	DILEMMA,
	DILEMMA_CHOICES,
	dilemmaOptionsOf,
	holdsDilemma,
	PICK_CHOICES,
	paceOf,
	setPace,
} from './options';

/** Dilemma's options as the room holds them, defaults filled in: the normal pace. */
const HELD: DilemmaOptions = { dilemmas: 10, pickSec: 15 };

/** The room's lobby, holding Dilemma with `HELD` unless told otherwise. */
function lobby(selected: LobbySnapshot['selected'] = { id: DILEMMA, options: HELD }) {
	return {
		selected,
		contentLocale: 'es',
		contentLocales: ['es', 'en'],
		mayStart: false,
		members: [],
		bots: null,
	} satisfies LobbySnapshot;
}

const IMPOSTOR = lobby({ id: 'impostor', options: {} });

describe('Dilemma’s options', () => {
	it('are as the room holds them', () => {
		expect(dilemmaOptionsOf(lobby())).toEqual(HELD);
	});

	it('are none while the room holds another game, or none', () => {
		expect(dilemmaOptionsOf(IMPOSTOR)).toBeUndefined();
		expect(dilemmaOptionsOf(lobby(null))).toBeUndefined();
	});

	it('are none when they’re off the API’s shape', () => {
		expect(dilemmaOptionsOf(lobby({ id: DILEMMA, options: { dilemmas: '10' } }))).toBe(undefined);
	});
});

describe('what the advanced options offer', () => {
	it('is the production client’s: 5, 10, 15 or 20 dilemmas, and 10, 15, 20 or 30 s to pick', () => {
		expect(DILEMMA_CHOICES).toEqual([5, 10, 15, 20]);
		expect(PICK_CHOICES).toEqual([10, 15, 20, 30]);
	});

	it('is only what the API documents', () => {
		const { min, max } = DILEMMA_RANGES.dilemmas;
		for (const dilemmas of DILEMMA_CHOICES) {
			expect(Number.isInteger(dilemmas) && dilemmas >= min && dilemmas <= max, `${dilemmas}`).toBe(
				true,
			);
		}
		for (const pickSec of PICK_CHOICES) {
			expect(DILEMMA_PICK_SECONDS, `${pickSec}`).toContain(pickSec);
		}
	});

	it('goes out, each one, over what the room holds', () => {
		for (const dilemmas of DILEMMA_CHOICES) {
			expect(changeDilemma(lobby(), { dilemmas }), `${dilemmas}`).not.toBeNull();
		}
		for (const pickSec of PICK_CHOICES) {
			expect(changeDilemma(lobby(), { pickSec }), `${pickSec}`).not.toBeNull();
		}
	});
});

describe('whether the room holds a change already', () => {
	it('is so when it holds Dilemma with every option the change names', () => {
		expect(holdsDilemma(lobby(), { dilemmas: 10, pickSec: 15 })).toBe(true);
		expect(holdsDilemma(lobby(), { dilemmas: 5 })).toBe(false);
	});

	it('isn’t so while it holds another game, or none', () => {
		expect(holdsDilemma(IMPOSTOR, { dilemmas: 10 })).toBe(false);
		expect(holdsDilemma(lobby(null), { dilemmas: 10 })).toBe(false);
	});
});

describe('a change of options', () => {
	it('goes out whole, with the change over what the room holds', () => {
		const held = lobby({ id: DILEMMA, options: { dilemmas: 20, pickSec: 15 } });
		expect(changeDilemma(held, { pickSec: 30 })?.payload).toEqual({
			gameId: DILEMMA,
			options: { dilemmas: 20, pickSec: 30 },
		});
	});

	it('picks Dilemma with the change alone while the room holds another game', () => {
		expect(changeDilemma(IMPOSTOR, { dilemmas: 15 })?.payload).toEqual({
			gameId: DILEMMA,
			options: { dilemmas: 15 },
		});
	});

	it('goes nowhere when it’s out of the range the server takes', () => {
		expect(changeDilemma(lobby(), { dilemmas: 21 })).toBeNull();
		expect(changeDilemma(lobby(), { pickSec: 25 })).toBeNull();
	});
});

describe('a pace', () => {
	it('sends both options it sets, over what the room holds', () => {
		for (const pace of ['quick', 'normal', 'long'] as const) {
			const custom = lobby({ id: DILEMMA, options: { dilemmas: 20, pickSec: 30 } });
			expect(setPace(custom, pace)?.payload, pace).toEqual({
				gameId: DILEMMA,
				options: DILEMMA_PRESETS[pace],
			});
		}
	});

	it('picks Dilemma at that pace while the room holds another game', () => {
		expect(setPace(IMPOSTOR, 'quick')?.payload).toEqual({
			gameId: DILEMMA,
			options: { dilemmas: 5, pickSec: 15 },
		});
	});

	it('is the one both options of which the room holds', () => {
		expect(paceOf(HELD)).toBe('normal');
		expect(paceOf({ ...HELD, dilemmas: 5 })).toBe('quick');
		expect(paceOf({ ...HELD, dilemmas: 15 })).toBe('long');
	});

	it('is none, "Custom", when the room’s options match none', () => {
		expect(paceOf({ ...HELD, dilemmas: 20 })).toBeNull();
		expect(paceOf({ ...HELD, pickSec: 10 })).toBeNull();
		expect(paceOf({ dilemmas: 5, pickSec: 30 })).toBeNull();
		// A value no lobby offers, as a newer server's, matches none either.
		expect(paceOf({ dilemmas: 7, pickSec: 12 })).toBeNull();
	});
});
