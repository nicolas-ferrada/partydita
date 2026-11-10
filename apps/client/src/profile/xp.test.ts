// The XP toward the next level, as the bar and its line show it: how full the bar is from the XP
// into the level and the XP it needs, as the server sent them, empty where the level needs nothing;
// how it fills from where it was, and that with less motion it doesn't; and its line, "15/60 XP · 45
// XP to level 8", with its singular, in both languages.
import { LOCALES, translator } from '@partydita/core';
import { EASE } from '@partydita/game-kit/motion';
import { describe, expect, it } from 'vitest';
import { FILL_MS, fillMotion, fillTransform, xpFill, xpLine, xpOf, xpToNext } from './xp';

const en = { t: translator('en') };
const es = { t: translator('es') };

describe('how full the bar is', () => {
	it('is the XP into the level of the XP it needs, as the server sent them', () => {
		expect(xpFill(15, 60)).toBe(0.25);
		expect(xpFill(0, 60)).toBe(0);
		expect(xpFill(60, 60)).toBe(1);
	});

	it('stays within the bar', () => {
		expect(xpFill(-5, 60)).toBe(0);
		expect(xpFill(90, 60)).toBe(1);
	});

	it('is empty where the level needs nothing', () => {
		expect(xpFill(0, 0)).toBe(0);
		expect(xpFill(15, 0)).toBe(0);
	});

	it('draws the fill slid in from its left, by how full it is', () => {
		expect(fillTransform(0.25)).toBe('translateX(-75%)');
		expect(fillTransform(1)).toBe('translateX(0%)');
		expect(fillTransform(0)).toBe('translateX(-100%)');
	});
});

describe('the bar filling', () => {
	const level = { into: 45, needed: 60 };

	it('fills from where it was to where it is, over 900 ms, easing out', () => {
		expect(fillMotion(15, level, false)).toEqual({
			frames: [{ transform: fillTransform(0.25) }, { transform: fillTransform(0.75) }],
			timing: { duration: FILL_MS, easing: EASE.outCubic },
		});
		expect(FILL_MS).toBe(900);
	});

	it('fills from empty when it was told so, as after a level up', () => {
		expect(fillMotion(0, level, false)?.frames[0]).toEqual({ transform: fillTransform(0) });
	});

	it('is drawn at once with less motion', () => {
		expect(fillMotion(15, level, true)).toBeNull();
	});

	it('is drawn at once where it wasn’t told where it was, or has nothing to fill', () => {
		expect(fillMotion(undefined, level, false)).toBeNull();
		expect(fillMotion(45, level, false)).toBeNull();
		expect(fillMotion(50, level, false)).toBeNull();
		expect(fillMotion(0, { into: 15, needed: 0 }, false)).toBeNull();
	});
});

describe('the XP line', () => {
	const seven = { level: 7, into: 15, needed: 60 };

	it('says the server’s numbers and what’s left to the next level', () => {
		expect(xpOf(en, seven)).toBe('15/60 XP');
		expect(xpToNext(en, seven)).toBe('45 XP to level 8');
		expect(xpLine(en, seven)).toBe('15/60 XP · 45 XP to level 8');
	});

	it('says them in Spanish from its own texts', () => {
		expect(xpLine(es, seven)).toBe(
			`${es.t('profile.xp', { into: 15, needed: 60 })} · ${es.t('profile.xpToNext', { left: 45, level: 8 })}`,
		);
		expect(es.t('profile.xpToNext', { left: 45, level: 8 })).not.toBe(
			en.t('profile.xpToNext', { left: 45, level: 8 }),
		);
	});

	it.each(LOCALES)('says 1 XP left in the singular in %s', (locale) => {
		const i18n = { t: translator(locale) };
		const one = { level: 7, into: 59, needed: 60 };
		expect(xpToNext(i18n, one)).toBe(i18n.t('profile.xpToNextOne', { level: 8 }));
		expect(xpToNext(i18n, one)).toContain('1 XP');
	});

	it('says the singular apart from the plural in Spanish', () => {
		expect(es.t('profile.xpToNextOne', { level: 8 })).not.toBe(
			es.t('profile.xpToNext', { left: 1, level: 8 }),
		);
	});

	it('says nothing left where the level needs nothing more', () => {
		const full = { level: 7, into: 60, needed: 60 };
		expect(xpToNext(en, full)).toBeUndefined();
		expect(xpLine(en, full)).toBe('60/60 XP');
		expect(xpLine(en, { level: 7, into: 0, needed: 0 })).toBe('0/0 XP');
	});

	it('writes its numbers in the language’s number format', () => {
		const big = { level: 30, into: 1250, needed: 13000 };
		expect(xpLine(en, big)).toBe('1,250/13,000 XP · 11,750 XP to level 31');
		expect(xpLine(es, big)).toContain('13.000');
		expect(xpLine(es, big)).toContain('11.750');
	});
});
