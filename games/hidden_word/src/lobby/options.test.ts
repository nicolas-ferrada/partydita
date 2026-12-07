import type { LobbySnapshot } from '@partydita/game-kit';
import { HIDDEN_WORD_PRESETS, type HiddenWordOptions } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import {
	changeHiddenWord,
	HIDDEN_WORD,
	hiddenWordOptionsOf,
	holdsHiddenWord,
	paceOf,
	setPace,
} from './options';

/** Hidden Word's options as the room holds them, defaults filled in: the normal pace. */
const HELD: HiddenWordOptions = { words: 5, turnSec: 0, autoMaxSec: 15 };

/** The room's lobby, holding Hidden Word with `HELD` unless told otherwise. */
function lobby(selected: LobbySnapshot['selected'] = { id: HIDDEN_WORD, options: HELD }) {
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

describe('Hidden Word’s options', () => {
	it('are as the room holds them', () => {
		expect(hiddenWordOptionsOf(lobby())).toEqual(HELD);
	});

	it('are none while the room holds another game, or none', () => {
		expect(hiddenWordOptionsOf(IMPOSTOR)).toBeUndefined();
		expect(hiddenWordOptionsOf(lobby(null))).toBeUndefined();
	});

	it('are none when they’re off the API’s shape', () => {
		expect(hiddenWordOptionsOf(lobby({ id: HIDDEN_WORD, options: { words: '5' } }))).toBe(
			undefined,
		);
	});
});

describe('whether the room holds a change already', () => {
	it('is so when it holds Hidden Word with every option the change names', () => {
		expect(holdsHiddenWord(lobby(), { words: 5, turnSec: 0 })).toBe(true);
		expect(holdsHiddenWord(lobby(), { words: 3 })).toBe(false);
	});

	it('isn’t so while it holds another game, or none', () => {
		expect(holdsHiddenWord(IMPOSTOR, { words: 5 })).toBe(false);
		expect(holdsHiddenWord(lobby(null), { words: 5 })).toBe(false);
	});
});

describe('a change of options', () => {
	it('goes out whole, with the change over what the room holds', () => {
		const held = lobby({ id: HIDDEN_WORD, options: { ...HELD, autoMaxSec: 10 } });
		expect(changeHiddenWord(held, { turnSec: 20 })?.payload).toEqual({
			gameId: HIDDEN_WORD,
			options: { words: 5, turnSec: 20, autoMaxSec: 10 },
		});
	});

	it('picks Hidden Word with the change alone while the room holds another game', () => {
		expect(changeHiddenWord(IMPOSTOR, { words: 8 })?.payload).toEqual({
			gameId: HIDDEN_WORD,
			options: { words: 8 },
		});
	});

	it('goes nowhere when it’s out of the range the server takes', () => {
		expect(changeHiddenWord(lobby(), { words: 11 })).toBeNull();
	});
});

describe('a pace', () => {
	it('sends every option it sets, over what the room holds', () => {
		for (const pace of ['quick', 'normal', 'long'] as const) {
			const custom = lobby({ id: HIDDEN_WORD, options: { words: 1, turnSec: 30, autoMaxSec: 10 } });
			expect(setPace(custom, pace)?.payload, pace).toEqual({
				gameId: HIDDEN_WORD,
				options: { ...HIDDEN_WORD_PRESETS[pace], autoMaxSec: 10 },
			});
		}
	});

	it('picks Hidden Word at that pace while the room holds another game', () => {
		expect(setPace(IMPOSTOR, 'quick')?.payload).toEqual({
			gameId: HIDDEN_WORD,
			options: HIDDEN_WORD_PRESETS.quick,
		});
	});

	it('is the one every option of which the room holds', () => {
		expect(paceOf(HELD)).toBe('normal');
		expect(paceOf({ ...HELD, words: 3 })).toBe('quick');
		expect(paceOf({ ...HELD, words: 8 })).toBe('long');
		// The longest automatic turn is in no pace: it leaves the pace alone.
		expect(paceOf({ ...HELD, autoMaxSec: 10 })).toBe('normal');
	});

	it('is none, "Custom", when the room’s options match none', () => {
		expect(paceOf({ ...HELD, words: 1 })).toBeNull();
		expect(paceOf({ ...HELD, turnSec: 15 })).toBeNull();
		expect(paceOf({ ...HELD, words: 3, turnSec: 10 })).toBeNull();
	});
});
