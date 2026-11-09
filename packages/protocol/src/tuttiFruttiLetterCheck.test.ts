import { describe, expect, it } from 'vitest';
import { checkTuttiFruttiLetter, normalizeTuttiFruttiText } from './tuttiFruttiLetterCheck';

/** The articles the view gives, in each content language. */
const ES = ['el', 'la', 'los', 'las', 'un', 'una', 'unos', 'unas'];
const EN = ['the', 'a', 'an'];

describe('normalizeTuttiFruttiText', () => {
	it('lowercases and takes the accents off, keeping ñ', () => {
		expect(normalizeTuttiFruttiText('Árbol')).toBe('arbol');
		expect(normalizeTuttiFruttiText('ÑANDÚ')).toBe('ñandu');
		expect(normalizeTuttiFruttiText('Pingüino')).toBe('pinguino');
		expect(normalizeTuttiFruttiText('Crème brûlée')).toBe('creme brulee');
		expect(normalizeTuttiFruttiText('Kraków')).toBe('krakow');
	});

	it('keeps a decomposed ñ, as some keyboards and pastes write it', () => {
		expect(normalizeTuttiFruttiText('Ñandú')).toBe('ñandu');
		expect(normalizeTuttiFruttiText('piña')).toBe('piña');
		expect(normalizeTuttiFruttiText('ñ́')).toBe('ñ');
	});

	it('turns - _ / . and other spaces into one space, trimmed', () => {
		expect(normalizeTuttiFruttiText('Coca-Cola')).toBe('coca cola');
		expect(normalizeTuttiFruttiText('Mr. Bean')).toBe('mr bean');
		expect(normalizeTuttiFruttiText('AC/DC')).toBe('ac dc');
		expect(normalizeTuttiFruttiText('snake_case')).toBe('snake case');
		expect(normalizeTuttiFruttiText('  Mono    araña  ')).toBe('mono araña');
		expect(normalizeTuttiFruttiText('...Mono')).toBe('mono');
	});

	it('drops every other character', () => {
		expect(normalizeTuttiFruttiText('¡Hola!')).toBe('hola');
		expect(normalizeTuttiFruttiText('4x4 🚙')).toBe('4x4');
		expect(normalizeTuttiFruttiText('Łódź')).toBe('odz');
		expect(normalizeTuttiFruttiText('Straße')).toBe('strae');
		expect(normalizeTuttiFruttiText('O’Higgins')).toBe('ohiggins');
		expect(normalizeTuttiFruttiText('東京')).toBe('');
	});
});

describe('checkTuttiFruttiLetter', () => {
	it('takes an answer that starts with the letter, accents and case aside', () => {
		expect(checkTuttiFruttiLetter('Monkey', 'M', EN)).toBe('ok');
		expect(checkTuttiFruttiLetter('mango', 'M', EN)).toBe('ok');
		expect(checkTuttiFruttiLetter('Ámbar', 'A', ES)).toBe('ok');
		expect(checkTuttiFruttiLetter('¡Mamá!', 'M', ES)).toBe('ok');
	});

	it('tells ñ from n', () => {
		expect(checkTuttiFruttiLetter('Ñandú', 'Ñ', ES)).toBe('ok');
		expect(checkTuttiFruttiLetter('Ñandú', 'Ñ', ES)).toBe('ok');
		expect(checkTuttiFruttiLetter('Nutria', 'Ñ', ES)).toBe('wrong_letter');
		expect(checkTuttiFruttiLetter('Ñandú', 'N', ES)).toBe('wrong_letter');
	});

	it('says an answer that doesn’t start with the letter', () => {
		expect(checkTuttiFruttiLetter('Red', 'M', EN)).toBe('wrong_letter');
		expect(checkTuttiFruttiLetter('Emu', 'M', EN)).toBe('wrong_letter');
	});

	it('counts the answer after one leading article', () => {
		expect(checkTuttiFruttiLetter('The Mummy', 'M', EN)).toBe('ok');
		expect(checkTuttiFruttiLetter('El Salvador', 'S', ES)).toBe('ok');
		expect(checkTuttiFruttiLetter('Unos Mocasines', 'M', ES)).toBe('ok');
		expect(checkTuttiFruttiLetter('The the end', 'T', EN)).toBe('ok');
		expect(checkTuttiFruttiLetter('The the end', 'E', EN)).toBe('wrong_letter');
	});

	it('says an answer that starts with the letter only through its article', () => {
		expect(checkTuttiFruttiLetter('La Paz', 'L', ES)).toBe('article');
		expect(checkTuttiFruttiLetter('Un Oso', 'U', ES)).toBe('article');
		expect(checkTuttiFruttiLetter('A Banana', 'A', EN)).toBe('article');
		expect(checkTuttiFruttiLetter('The Ring', 'T', EN)).toBe('article');
	});

	it('takes an article only as a whole word', () => {
		expect(checkTuttiFruttiLetter('Theater', 'T', EN)).toBe('ok');
		expect(checkTuttiFruttiLetter('Another', 'A', EN)).toBe('ok');
		expect(checkTuttiFruttiLetter('Lasaña', 'L', ES)).toBe('ok');
		expect(checkTuttiFruttiLetter('Unicornio', 'U', ES)).toBe('ok');
		expect(checkTuttiFruttiLetter('La', 'L', ES)).toBe('ok');
		expect(checkTuttiFruttiLetter('La-Paz', 'L', ES)).toBe('article');
	});

	it('takes no article off with none in the content language', () => {
		expect(checkTuttiFruttiLetter('The Ring', 'T', [])).toBe('ok');
		expect(checkTuttiFruttiLetter('The Ring', 'R', [])).toBe('wrong_letter');
	});

	it('says an answer is empty with fewer than 2 letters once without its article', () => {
		for (const answer of ['', '   ', 'M', 'M.', '¡M!', 'The M', 'La M', '🐒', '...']) {
			const articles = answer.startsWith('La') ? ES : EN;
			expect(checkTuttiFruttiLetter(answer, 'M', articles), answer).toBe('empty');
		}
		expect(checkTuttiFruttiLetter('Mo', 'M', EN)).toBe('ok');
		expect(checkTuttiFruttiLetter('M M', 'M', EN)).toBe('ok');
		expect(checkTuttiFruttiLetter('M-1', 'M', EN)).toBe('ok');
	});
});
