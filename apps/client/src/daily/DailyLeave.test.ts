// The ask before leaving the Daily Trivia mid-question, drawn to HTML: what leaving costs, "Leave"
// and "Stay", the tap outside staying, in English and from the Spanish texts.
import { translator, type Locale } from '@partydita/core';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import DailyLeave from './DailyLeave.svelte';

const es = translator('es');

function draw(locale: Locale = 'en'): string {
	return render(DailyLeave, {
		props: {
			i18n: { t: translator(locale) },
			claimBack: () => () => {},
			onStay: () => {},
			onLeave: () => {},
		},
	}).body.replace(/<!--.*?-->/g, '');
}

const buttons = (html: string) =>
	[...html.matchAll(/<button([^>]*)>(.*?)<\/button>/gs)].map(([, attributes, inside]) => {
		const label = /aria-label="([^"]+)"/.exec(attributes ?? '')?.[1];
		return label ?? (inside ?? '').replace(/<[^>]+>/g, '').trim();
	});

describe('DailyLeave', () => {
	it('asks in an alert named by its question, with "Leave" and "Stay", a tap outside staying', () => {
		const html = draw();
		const named = /role="alertdialog" aria-modal="true" aria-labelledby="([^"]+)"/.exec(html)?.[1];
		expect(html).toMatch(
			new RegExp(`<h2 id="${named ?? '-'}"[^>]*>Leave the Daily Trivia\\?</h2>`),
		);
		const described = /aria-describedby="([^"]+)"/.exec(html)?.[1];
		expect(html).toMatch(
			new RegExp(
				`id="${described ?? '-'}"[^>]*>You can continue later; that question counts as wrong.</p>`,
			),
		);
		expect(buttons(html)).toEqual(['Stay', 'Leave', 'Stay']);
	});

	it('says it in Spanish', () => {
		const html = draw('es');
		expect(html).toContain(es('daily.leaveTitle'));
		expect(html).toContain(es('daily.leaveAsk'));
		expect(buttons(html)).toEqual([es('daily.stay'), es('daily.leave'), es('daily.stay')]);
	});
});
