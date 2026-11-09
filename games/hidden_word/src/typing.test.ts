import { describe, expect, it } from 'vitest';
import { foldLetter, typedKey, type KeyPress } from './typing';

const SPANISH = 'abcdefghijklmnñopqrstuvwxyz';
const ENGLISH = 'abcdefghijklmnopqrstuvwxyz';

describe('a letter typed on a physical keyboard', () => {
	it('is the alphabet’s, lowercase', () => {
		expect(foldLetter(ENGLISH, 'a')).toBe('a');
		expect(foldLetter(ENGLISH, 'A')).toBe('a');
	});

	it('is its plain letter where it’s accented', () => {
		expect(foldLetter(SPANISH, 'á')).toBe('a');
		expect(foldLetter(SPANISH, 'Ü')).toBe('u');
		expect(foldLetter(ENGLISH, 'ç')).toBe('c');
		// Its accent apart, as some keyboards send it.
		expect(foldLetter(ENGLISH, 'é')).toBe('e');
	});

	it('keeps ñ where the alphabet has it, and takes it as n where it doesn’t', () => {
		expect(foldLetter(SPANISH, 'ñ')).toBe('ñ');
		expect(foldLetter(SPANISH, 'Ñ')).toBe('ñ');
		expect(foldLetter(ENGLISH, 'ñ')).toBe('n');
	});

	it('is none for a key that isn’t one of the alphabet’s letters', () => {
		for (const key of ['ß', '1', ' ', '-', 'Shift', 'ArrowLeft', 'Dead', 'Process', 'ab']) {
			expect(foldLetter(ENGLISH, key), key).toBeNull();
		}
	});
});

describe('a physical key while the word is risked', () => {
	const press = (key: string, extra: Partial<KeyPress> = {}): KeyPress => ({
		key,
		ctrlKey: false,
		metaKey: false,
		altKey: false,
		isComposing: false,
		...extra,
	});
	const at = { alphabet: SPANISH, guessed: ['a', 'x'], full: false, controlFocused: false };

	it('types a letter of the alphabet not asked yet, accented ones as their plain letter', () => {
		expect(typedKey(press('p'), at)).toEqual({ kind: 'letter', letter: 'p' });
		expect(typedKey(press('Ó'), at)).toEqual({ kind: 'letter', letter: 'o' });
		expect(typedKey(press('ñ'), at)).toEqual({ kind: 'letter', letter: 'ñ' });
		expect(typedKey(press('A'), at)).toBeNull();
		expect(typedKey(press('á'), at)).toBeNull();
	});

	it('leaves Ctrl, Cmd and Alt combinations alone, and a word being composed', () => {
		expect(typedKey(press('p', { ctrlKey: true }), at)).toBeNull();
		expect(typedKey(press('p', { metaKey: true }), at)).toBeNull();
		expect(typedKey(press('p', { altKey: true }), at)).toBeNull();
		expect(typedKey(press('Backspace', { ctrlKey: true }), at)).toBeNull();
		expect(typedKey(press('p', { isComposing: true }), at)).toBeNull();
		expect(typedKey(press('Process'), at)).toBeNull();
	});

	it('erases the last letter with Backspace', () => {
		expect(typedKey(press('Backspace'), at)).toEqual({ kind: 'erase' });
	});

	it('sends with Enter once every hidden tile is filled, unless a control takes it', () => {
		expect(typedKey(press('Enter'), { ...at, full: true })).toEqual({ kind: 'send' });
		expect(typedKey(press('Enter'), at)).toBeNull();
		expect(typedKey(press('Enter'), { ...at, full: true, controlFocused: true })).toBeNull();
	});
});
