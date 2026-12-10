// A dilemma's reveal drawn to HTML, as the production client's, in English and Spanish: each
// option's share, how many picked it and who, the side more picked popping and the other washed out,
// the player's pick ringed, their line, and what comes next. Every number on it is the view's, and
// one who watches has no line and nothing ringed.
import type { GameSeat, GameSnapshot, GameTranslate } from '@partydita/game-kit';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import { ANA, BETO, contextOf, snapshotOf, translatorOf, VIEWS, ZOE } from '../fixtures';
import Game from '../Game.svelte';
import { en } from '../texts/en';
import { es } from '../texts/es';

const LANGUAGES = { en: translatorOf(en), es: translatorOf(es) } as const;
const t = LANGUAGES.en;

/** The screen's HTML, without the markers Svelte leaves for hydration. */
const draw = (room: GameSnapshot, texts: GameTranslate<typeof en> = t): string =>
	render(Game, { props: { context: contextOf(room, texts) } }).body.replace(/<!--.*?-->/g, '');

/** The reveal, its result changed by `result` and its view by `view`, on Beto's screen unless told. */
const revealOf = (
	/** As the server sends it: the reader checks it. */
	result: object = {},
	view: object = {},
	room: Parameters<typeof snapshotOf>[1] = {},
): GameSnapshot =>
	snapshotOf('reveal', {
		view: { ...VIEWS.reveal, ...view, result: { ...VIEWS.reveal.result, ...result } },
		...room,
	});

/** Each half as drawn: its look, whether it pops, and what a screen reader hears of it. */
function optionsOf(html: string): { look: string[]; label: string; popping: boolean }[] {
	return [
		...html.matchAll(
			/<div class="cell[^"]*">\s*(<div class="pop[^"]*"[^>]*>\s*)?<div class="half ([^"]*)" role="img" aria-label="([^"]*)"[^>]*>/g,
		),
	].map(([, pop, look, label]) => ({
		label: label ?? '',
		popping: pop !== undefined,
		look: (look ?? '').split(/\s+/).filter((name) => !name.startsWith('svelte-')),
	}));
}

/** Each half's share, as it reads. */
const sharesOf = (html: string): string[] =>
	[...html.matchAll(/<span class="share[^"]*">([^<]*)<\/span>/g)].map(
		([, share]) => share?.trim() ?? '',
	);

/** The player's line, or undefined where there's none. */
const lineOf = (html: string): { text: string; gained: boolean } | undefined => {
	const found = /<p class="line([^"]*)" role="status">([^<]*)<\/p>/.exec(html);
	return found === null
		? undefined
		: { text: (found[2] ?? '').trim(), gained: /\bgained\b/.test(found[1] ?? '') };
};

describe('a dilemma’s reveal', () => {
	it('shows each option’s share as the view says, never as its counts would make it', () => {
		// Two against one would be 67 and 33.
		const html = draw(revealOf({ counts: [2, 1], shares: [40, 60], majority: 1 }));
		expect(sharesOf(html)).toEqual(['40%', '60%']);
		expect(html).toContain('>2 picked it<');
		expect(html).toContain('>1 picked it<');
	});

	it('pops the side the view says more picked and washes out the other, whatever the counts say', () => {
		const options = optionsOf(draw(revealOf({ counts: [2, 1], shares: [40, 60], majority: 1 })));
		expect(options.map(({ popping }) => popping)).toEqual([false, true]);
		expect(options.map(({ look }) => look.includes('washed'))).toEqual([true, false]);
	});

	it('pops and washes out neither on a tie', () => {
		const tie = { counts: [2, 2], shares: [50, 50], majority: null } as const;
		const options = optionsOf(draw(revealOf(tie)));
		expect(options.map(({ popping }) => popping)).toEqual([false, false]);
		expect(options.map(({ look }) => look.includes('washed'))).toEqual([false, false]);
		expect(sharesOf(draw(revealOf(tie)))).toEqual(['50%', '50%']);
	});

	it('rings the player’s pick with “Your pick” over it, as the view’s result has it', () => {
		const html = draw(revealOf());
		expect(optionsOf(html).map(({ look }) => look.includes('mine'))).toEqual([false, true]);
		expect(optionsOf(html)[1]?.label).toBe('kit.option B Tacos forever. Your pick. 1 picked it');
		expect(html).toContain(t('choose.yourPick'));
		const ana = draw(revealOf({}, {}, { you: ANA }));
		expect(optionsOf(ana).map(({ look }) => look.includes('mine'))).toEqual([true, false]);
	});

	it('rings the player’s pick on the side fewer picked, washed out', () => {
		const look = optionsOf(draw(revealOf()))[1]?.look;
		expect(look).toContain('mine');
		expect(look).toContain('washed');
	});

	it('gives one who watches no line and rings nothing', () => {
		for (const room of [
			{ you: ZOE },
			{ watching: true },
			{ own: { index: 3, role: 'spectator' } },
		]) {
			const html = draw(revealOf({}, {}, room));
			const at = JSON.stringify(room);
			expect(lineOf(html), at).toBeUndefined();
			expect(
				optionsOf(html).map(({ look }) => look.includes('mine')),
				at,
			).toEqual([false, false]);
			expect(html, at).not.toContain(t('choose.yourPick'));
			expect(html, at).toContain(t('reveal.next'));
		}
	});

	it('says the player’s line from the view’s points, yellow where they scored, in each language', () => {
		for (const [language, texts] of Object.entries(LANGUAGES)) {
			const lines = [
				lineOf(draw(revealOf({}, {}, { you: ANA }), texts)),
				lineOf(draw(revealOf(), texts)),
				lineOf(draw(revealOf({}, {}, { you: 'p-dani' }), texts)),
			];
			expect(lines, language).toEqual([
				{ text: texts('reveal.likeYouOne', { points: 1 }), gained: true },
				{ text: texts('reveal.alone'), gained: false },
				{ text: texts('reveal.none'), gained: false },
			]);
		}
		// The counts would say one picked like Ana.
		const points = { ...VIEWS.reveal.result.points, [ANA]: 3 };
		expect(lineOf(draw(revealOf({ points }, {}, { you: ANA })))).toEqual({
			text: '3 picked like you +3',
			gained: true,
		});
	});

	it('says it was unanimous where nobody picked the other side', () => {
		const result = {
			picks: { [ANA]: 0, [BETO]: 0, 'p-caro': 0, 'p-dani': null },
			points: { [ANA]: 2, [BETO]: 2, 'p-caro': 2, 'p-dani': 0 },
			counts: [3, 0],
			shares: [100, 0],
			majority: 0,
		} as const;
		for (const [language, texts] of Object.entries(LANGUAGES)) {
			const html = draw(revealOf(result), texts);
			expect(lineOf(html), language).toEqual({
				text: texts('reveal.unanimous', { points: 2 }),
				gained: true,
			});
			expect(sharesOf(html), language).toEqual(['100%', '0%']);
			expect(html, language).toContain(`>${texts('reveal.nobody')}<`);
		}
	});

	it('says the next dilemma comes, or the results after the last, in each language', () => {
		for (const [language, texts] of Object.entries(LANGUAGES)) {
			expect(draw(revealOf(), texts), language).toContain(`>${texts('reveal.next')}</p>`);
			const last = draw(revealOf({}, { index: 9 }), texts);
			expect(last, language).toContain(`>${texts('reveal.results')}</p>`);
			expect(last, language).not.toContain(texts('reveal.next'));
		}
	});

	it('shows up to eight faces of who picked a side, then how many more: nine against three', () => {
		const twelve = Array.from({ length: 12 }, (_, i) => `p-${i}`);
		const seats: GameSeat[] = twelve.map((id, i) => ({
			id,
			name: `Player ${i}`,
			avatar: null,
			character: { body: 'pink', accessory: 'none', accent: 'pink' },
			bot: i > 0,
			away: false,
		}));
		const result = {
			picks: Object.fromEntries(twelve.map((id, i) => [id, i < 9 ? 0 : 1])),
			points: Object.fromEntries(twelve.map((id, i) => [id, i < 9 ? 8 : 2])),
			counts: [9, 3],
			shares: [75, 25],
			majority: 0,
		} as const;
		const html = draw(
			revealOf(
				result,
				{ players: twelve, picked: twelve, scores: {} },
				{ you: 'p-0', seats, host: 'p-0' },
			),
		);
		const sides = html.split('class="cell').slice(1);
		const faces = (side: string | undefined): number =>
			(side?.match(/<span class="ring[^"]*">/g) ?? []).length;
		expect(sides.map(faces)).toEqual([8, 3]);
		expect(sides[0]).toContain('>kit.andMore 1</span>');
		expect(sides[1]).not.toContain('kit.andMore');
		expect(sharesOf(html)).toEqual(['75%', '25%']);
		expect(lineOf(html)).toEqual({ text: '8 picked like you +8', gained: true });
	});

	it('draws the option, smaller, under its share and how many picked it', () => {
		const html = draw(revealOf());
		for (const option of VIEWS.reveal.dilemma.options) {
			expect(html).toContain(`>${option}</span>`);
		}
		expect(html.indexOf('67%')).toBeLessThan(html.indexOf('>2 picked it<'));
		expect(html.indexOf('>2 picked it<')).toBeLessThan(html.indexOf('>Pizza forever<'));
	});
});
