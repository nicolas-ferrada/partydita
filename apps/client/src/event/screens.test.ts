// What an event's screens say and when, apart from a browser: the texts, the clock, the button that
// moves it on and the character each guest gets.
import { LOCALES } from '@partydita/core';
import type { EventView } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { nextLabel } from './hosting.svelte';
import { characterOf, crowdSize } from './look';
import { browserLanguage, EVENT_TEXTS, eventLanguage } from './texts';
import { isClosed, isReading, secondsLeft, shareLeft } from './timing';

const view = {
	phase: 'question',
	index: 0,
	total: 3,
	opensAt: 10_000,
	closesAt: 30_000,
} as unknown as EventView;

describe('the page’s texts', () => {
	it('keep each parameter in every language', () => {
		const params = (text: string) => [...text.matchAll(/\{\w+\}/g)].map(([name]) => name).sort();
		for (const [key, text] of Object.entries(EVENT_TEXTS.en)) {
			for (const locale of LOCALES) {
				const other = EVENT_TEXTS[locale][key as keyof typeof EVENT_TEXTS.en];
				expect(params(other), `${locale} ${key}`).toEqual(params(text));
			}
		}
	});

	it('speak the event’s language, whatever its region, and English for one it lacks', () => {
		expect(eventLanguage('es-CL').locale).toBe('es');
		expect(eventLanguage('fr').locale).toBe('en');
		expect(eventLanguage('es').t('question', { n: 2, total: 8 })).toBe('Pregunta 2 de 8');
		expect(browserLanguage(['fr', 'pt-BR', 'en']).locale).toBe('pt');
	});
});

describe('the question’s clock', () => {
	it('starts as the options show, and ends by the server’s time', () => {
		expect(isReading(view, 9_999)).toBe(true);
		expect(isReading(view, 10_000)).toBe(false);
		expect(shareLeft(view, 5_000)).toBe(1);
		expect(shareLeft(view, 20_000)).toBe(0.5);
		expect(secondsLeft(view, 29_100)).toBe(1);
		expect(isClosed(view, 29_999)).toBe(false);
		expect(isClosed(view, 30_000)).toBe(true);
		expect(secondsLeft(view, 40_000)).toBe(0);
	});

	it('says nothing before the server’s time is known', () => {
		expect(isReading(view, null)).toBe(false);
		expect(secondsLeft(view, null)).toBeNull();
	});
});

describe('the host’s button', () => {
	it('says what comes next', () => {
		const label = (change: Partial<EventView>) => nextLabel({ ...view, ...change });
		expect(label({ phase: 'lobby' })).toBe('start');
		expect(label({ phase: 'question' })).toBe('close');
		expect(label({ phase: 'reveal' })).toBe('next');
		expect(label({ phase: 'reveal', index: 2 })).toBe('results');
		expect(label({ phase: 'over' })).toBeNull();
	});
});

describe('the crowd on the big screen', () => {
	it('stands smaller the more there are, and always where they fit, until the plaza is full', () => {
		const room = ({ across, rows }: { across: number; rows: number }) => across * rows;
		const full = crowdSize(1_000);
		for (let count = 1; count <= room(full); count += 1) {
			expect(room(crowdSize(count)), String(count)).toBeGreaterThanOrEqual(count);
			expect(crowdSize(count).across).toBeLessThanOrEqual(crowdSize(count + 1).across);
		}
		expect(crowdSize(room(full) + 1)).toEqual(full);
	});
});

describe('a guest’s character', () => {
	it('is the same on every screen, and not everyone’s', () => {
		expect(characterOf('ana')).toEqual(characterOf('ana'));
		const looks = new Set(
			Array.from({ length: 40 }, (_, i) => JSON.stringify(characterOf(`guest-${i}`))),
		);
		expect(looks.size).toBeGreaterThan(30);
	});
});
