// What the card after a game says: each part only where the news says so, with the server's numbers
// as they came, in the production client's words, in English and from the Spanish texts.
import { translator, type Locale } from '@partydita/core';
import type { ProgressMessage } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { mineLines, othersLine } from './afterGameLines';

const i18nIn = (locale: Locale) => ({ t: translator(locale) });
const EN = i18nIn('en');
const ES = i18nIn('es');
const es = ES.t;

const XP: ProgressMessage = {
	t: 'progress',
	game: 'quiz',
	xp: 12,
	levelFrom: 7,
	level: 7,
	into: 27,
	needed: 120,
	unlocked: [],
};

describe('what the game gave the player', () => {
	it('says the XP alone, and fills the bar from where it was', () => {
		expect(mineLines(EN, XP, false)).toEqual({
			xp: '+12 XP',
			coins: null,
			levelUp: null,
			daily: null,
			newRank: null,
			founder: null,
			guest: null,
			achievements: [],
			was: 15,
		});
	});

	it('says the coins the game gave by the number for the eyes and the count for screen readers, and none where it gave none', () => {
		expect(mineLines(EN, { ...XP, coins: 6 }, false).coins).toEqual({
			text: '+6',
			label: '6 coins',
		});
		expect(mineLines(EN, { ...XP, coins: 1 }, false).coins).toEqual({
			text: '+1',
			label: '1 coin',
		});
		expect(mineLines(EN, { ...XP, coins: 0 }, false).coins).toBeNull();
		expect(mineLines(ES, { ...XP, coins: 6 }, false).coins).toEqual({
			text: '+6',
			label: '6 monedas',
		});
	});

	it('says a level up, and fills the bar from empty', () => {
		const lines = mineLines(EN, { ...XP, levelFrom: 6, level: 7, into: 5 }, false);
		expect(lines.levelUp).toBe('You reached level 7!');
		expect(lines.was).toBe(0);
		// Silver from 6 to 7: no new rank.
		expect(lines.newRank).toBeNull();
	});

	it('says a new rank where the levels before and after are of different ranks', () => {
		expect(mineLines(EN, { ...XP, levelFrom: 4, level: 5 }, false).newRank).toBe(
			'New rank: Silver! Your photo gets a new frame.',
		);
		expect(mineLines(EN, { ...XP, levelFrom: 9, level: 11 }, false).newRank).toBe(
			'New rank: Gold! Your photo gets a new frame.',
		);
	});

	it('says the part the Daily Trivia doubled where the server sends it', () => {
		expect(mineLines(EN, { ...XP, daily: 6 }, false).daily).toBe('×2 for the Daily Trivia: +6 XP');
	});

	it('says the player became a founder where the server says so', () => {
		expect(mineLines(EN, { ...XP, levelFrom: 4, level: 5, founder: true }, false).founder).toBe(
			'You’re a Founder now!',
		);
	});

	it('tells a guest who could keep it where to, from their profile', () => {
		expect(mineLines(EN, XP, true).guest).toBe(
			'As a guest, this stays on this device only. Keep it by signing in from your profile.',
		);
	});

	it('names each achievement unlocked, in the server’s order, a newer one as new', () => {
		expect(
			mineLines(EN, { ...XP, unlocked: ['detective', 'first_game', 'later_one'] }, false)
				.achievements,
		).toEqual([
			{ id: 'detective', text: 'Achievement: Detective' },
			{ id: 'first_game', text: 'Achievement: First game' },
			{ id: 'later_one', text: 'Achievement: A new achievement' },
		]);
	});

	it('writes the server’s numbers in the language’s way', () => {
		expect(mineLines(EN, { ...XP, xp: 12_500, into: 12_600 }, false).xp).toBe('+12,500 XP');
		expect(mineLines(ES, { ...XP, xp: 12_500, into: 12_600 }, false).xp).toBe('+12.500 XP');
	});

	it('says it all from the Spanish texts', () => {
		const lines = mineLines(
			ES,
			{ ...XP, levelFrom: 4, level: 5, founder: true, daily: 6, unlocked: ['detective'] },
			true,
		);
		expect(lines.levelUp).toBe(es('afterGame.levelUp', { level: 5 }));
		expect(lines.daily).toBe(es('afterGame.daily', { xp: 6 }));
		expect(lines.newRank).toBe(es('afterGame.newRank', { rank: es('profile.rank.silver') }));
		expect(lines.founder).toBe(es('afterGame.founder'));
		expect(lines.guest).toBe(es('afterGame.guest'));
		expect(lines.achievements[0]?.text).toBe(
			es('afterGame.achievement', { name: es('achievements.detective.name') }),
		);
	});
});

describe('who else went up a level', () => {
	const ana = { id: 'p-ana', name: 'Ana', level: 6 };
	const beto = { id: 'p-beto', name: 'Beto', level: 8 };
	const caro = { id: 'p-caro', name: 'Caro', level: 4 };

	it('says nothing with nobody', () => {
		expect(othersLine(EN, [])).toBeNull();
	});

	it('names one with their level', () => {
		expect(othersLine(EN, [beto])).toBe('Beto reached level 8');
		expect(othersLine(ES, [beto])).toBe(es('afterGame.otherLevelUp', { name: 'Beto', level: 8 }));
	});

	it('joins several as a podium joins them, in one line', () => {
		expect(othersLine(EN, [beto, caro])).toBe('Beto and Caro leveled up');
		expect(othersLine(EN, [ana, beto, caro])).toBe('Ana, Beto and Caro leveled up');
		expect(othersLine(ES, [ana, beto, caro])).toBe(
			es('afterGame.othersLevelUp', { names: `Ana, Beto ${es('afterGame.and')} Caro` }),
		);
	});
});
