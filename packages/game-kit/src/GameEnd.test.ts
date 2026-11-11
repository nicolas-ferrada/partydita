// A game's end, drawn to HTML: the podium or a trophy, the game's headline and the line under it,
// everyone with their place and points, what the game adds under them, when the room goes back to
// the lobby, the host's way back now, and "Share" where the app offers it.
import { translator } from '@partydita/core';
import { createRawSnippet } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import type { GameSeat } from './context';
import GameEnd from './GameEnd.svelte';
import ShareFixture from './Share.fixture.svelte';
import type { SharedResult } from './share';
import { standingsOf } from './standings';

const kit = translator('en');

const NAMES: Readonly<Record<string, string>> = {
	'p-ana': 'Ana',
	'p-beto': 'Beto',
	'p-caro': 'Caro',
	'p-dani': 'Dani',
};
const IDS = Object.keys(NAMES);
// A preset's avatar, an icon with no letter in it, so that a row's text is only the list's.
const SEATS: readonly GameSeat[] = IDS.map((id) => ({
	id,
	name: NAMES[id] ?? id,
	avatar: 'p:rocket',
	bot: false,
	away: false,
}));

const NOW = 1_000_000;

/** Beto's end, Ana and Beto tied at the top, with whatever `extra` changes. */
const propsOf = (extra: object = {}) => ({
	kit,
	clock: { now: () => NOW },
	deadline: NOW + 17_000,
	standings: standingsOf({ 'p-ana': 15, 'p-beto': 15, 'p-caro': 6, 'p-dani': 4 }, IDS),
	podium: true,
	headline: 'Ana and Beto win!',
	seatOf: (id: string) => SEATS.find((seat) => seat.id === id),
	nameOf: (id: string) => NAMES[id] ?? id,
	labelOf: (id: string) => (id === 'p-beto' ? kit('kit.you', { name: 'Beto' }) : (NAMES[id] ?? id)),
	hosting: false,
	watching: false,
	disabled: false,
	onback() {},
	...extra,
});

/** The screen's HTML, without the markers Svelte leaves for hydration. */
const draw = (extra: object = {}): string =>
	render(GameEnd, { props: propsOf(extra) }).body.replace(/<!--.*?-->/g, '');

const said = (html: string): string =>
	html
		.replace(/<[^>]+>/g, ' ')
		.replace(/\s+/g, ' ')
		.trim();

/** Each item of the ranking, as it reads. */
const rowsOf = (html: string): string[] =>
	[
		...(/<ol class="rows[^"]*"[^>]*>([\s\S]*?)<\/ol>/.exec(html)?.[1] ?? '').matchAll(
			/<li[^>]*>([\s\S]*?)<\/li>/g,
		),
	].map(([, row]) => said(row ?? ''));

/** The podium's steps as they read, second, first and third: name, points and place. */
const stepsOf = (html: string): string[] =>
	[...html.matchAll(/<div class="stand[^"]*">([\s\S]*?)<\/span>\s*<\/div>/g)].map(([, step]) =>
		said(step ?? ''),
	);

const snippet = (html: string) => createRawSnippet(() => ({ render: () => html }));

describe('GameEnd', () => {
	it('stands the top three on the podium by their names, a tie sharing the first place', () => {
		expect(stepsOf(draw())).toEqual([
			`Beto ${kit('kit.points', { count: 15 })} 1`,
			`Ana ${kit('kit.points', { count: 15 })} 1`,
			`Caro ${kit('kit.points', { count: 6 })} 3`,
		]);
	});

	it('ranks everyone with their place, as the list names them, and their points', () => {
		expect(rowsOf(draw())).toEqual([
			`1. Ana ${kit('kit.points', { count: 15 })}`,
			`1. ${kit('kit.you', { name: 'Beto' })} ${kit('kit.points', { count: 15 })}`,
			`3. Caro ${kit('kit.points', { count: 6 })}`,
			`4. Dani ${kit('kit.points', { count: 4 })}`,
		]);
	});

	it('words the points as the game does', () => {
		const html = draw({ points: (count: number) => `${count} pts` });
		expect(stepsOf(html)[0]).toBe('Beto 15 pts 1');
		expect(rowsOf(html)[3]).toBe('4. Dani 4 pts');
	});

	it('says a line under each one’s name where the game has one, as how many they got right', () => {
		const right: Readonly<Record<string, number>> = { 'p-ana': 7, 'p-beto': 6, 'p-caro': 3 };
		const html = draw({
			detailOf: (id: string) => (id in right ? `${right[id]}/10 right` : ''),
		});
		expect(rowsOf(html)).toEqual([
			`1. Ana 7/10 right ${kit('kit.points', { count: 15 })}`,
			`1. ${kit('kit.you', { name: 'Beto' })} 6/10 right ${kit('kit.points', { count: 15 })}`,
			`3. Caro 3/10 right ${kit('kit.points', { count: 6 })}`,
			`4. Dani ${kit('kit.points', { count: 4 })}`,
		]);
		expect(html.match(/class="detail[^"]*">\d+\/10 right</g)).toHaveLength(3);
		expect(draw()).not.toContain('class="detail');
	});

	it('stands a trophy alone where the game stands no podium', () => {
		const html = draw({ podium: false });
		expect(html).not.toContain('class="podium');
		expect(html).toContain('class="trophy');
		expect(rowsOf(html)).toHaveLength(4);
	});

	it('stands neither a podium nor a trophy where the game’s end has neither', () => {
		const html = draw({ podium: false, trophy: false });
		expect(html).not.toContain('class="podium');
		expect(html).not.toContain('class="trophy');
		// The headline opens it, with no room over it.
		expect(html).toMatch(/<p class="headline top[\s"][^>]*role="status">Ana and Beto win!<\/p>/);
		expect(draw()).not.toContain('class="headline top');
		expect(rowsOf(html)).toHaveLength(4);
		expect(draw({ trophy: false })).toContain('class="podium');
	});

	it('draws each one’s row as the game does, given their standing, in the ranking’s order', () => {
		const row = createRawSnippet(
			(standing: () => { id: string; total: number; place: number }) => ({
				render: () => {
					const { id, total, place } = standing();
					return `<p class="own">#${place} ${NAMES[id] ?? id}: ${total}</p>`;
				},
			}),
		);
		const html = draw({ row });
		expect(rowsOf(html)).toEqual(['#1 Ana: 15', '#1 Beto: 15', '#3 Caro: 6', '#4 Dani: 4']);
		// Game-kit's own row of points.
		expect(html).not.toMatch(/class="row[\s"]/);
	});

	it('says the game’s headline as a status, and the line under it where the game has one', () => {
		const html = draw({ detail: 'More unique answers broke the tie' });
		expect(html).toMatch(/<p class="headline[^"]*" role="status">Ana and Beto win!<\/p>/);
		expect(html).toMatch(/<p class="detail[^"]*">More unique answers broke the tie<\/p>/);
		const none = draw({ headline: null });
		expect(none).not.toContain('role="status"');
		expect(none).not.toContain('class="detail');
	});

	it('puts what the game adds under the ranking, and its note at the foot', () => {
		const html = draw({
			children: snippet('<p class="words">The words</p>'),
			note: snippet('<p class="note">Not sent</p>'),
			hosting: true,
		});
		const order = ['class="rows', 'class="words', 'class="lobby', 'class="back', 'class="note'];
		const at = order.map((mark) => html.indexOf(mark));
		expect(at.every((index) => index >= 0)).toBe(true);
		expect(at).toEqual([...at].sort((a, b) => a - b));
	});

	it('says when the room goes back to the lobby, by the phase’s deadline', () => {
		expect(draw()).toContain(kit('kit.lobbyIn', { seconds: 17 }));
		expect(draw({ deadline: null })).not.toContain('class="lobby');
	});

	it('gives the host “Back to the lobby”, off while it can’t be pressed, and no one else', () => {
		const back = new RegExp(`<button(?![^>]*disabled)[^>]*>\\s*${kit('kit.toLobby')}\\s*</button>`);
		expect(draw({ hosting: true })).toMatch(back);
		expect(draw()).not.toContain('<button');
		expect(draw({ hosting: true, disabled: true })).toMatch(
			new RegExp(`<button[^>]*disabled[^>]*>\\s*${kit('kit.toLobby')}`),
		);
	});

	it('gives a host who only watches, as one who came in mid-game, no “Back to the lobby”', () => {
		expect(draw({ hosting: true, watching: true })).not.toContain('<button');
		expect(draw({ watching: true })).not.toContain('<button');
	});
});

describe('GameEnd’s “Share”', () => {
	const share = () => {};
	const night: SharedResult = { podium: [] };

	/** The end under a frame that offers sharing, or doesn't, with whatever `extra` changes. */
	const drawUnder = (offered: boolean, extra: object = {}): string =>
		render(ShareFixture, {
			props: { share: offered ? share : undefined, end: propsOf(extra) },
		}).body.replace(/<!--.*?-->/g, '');

	const SHARE = new RegExp(`<div class="share[^"]*"><button[^>]*>[\\s\\S]*?${kit('share.share')}`);

	it('stands under the podium where the app offers sharing, for everyone who sees it', () => {
		for (const extra of [{}, { watching: true }, { hosting: true }]) {
			const html = drawUnder(true, extra);
			expect(html).toMatch(SHARE);
			const order = ['class="podium', 'class="share', 'class="headline', 'class="rows'];
			const at = order.map((mark) => html.indexOf(mark));
			expect(at.every((index) => index >= 0)).toBe(true);
			expect(at).toEqual([...at].sort((a, b) => a - b));
		}
	});

	it('stands nowhere the app doesn’t offer sharing', () => {
		expect(drawUnder(false)).not.toContain('class="share');
		expect(draw()).not.toContain('class="share');
	});

	it('stands nowhere without a podium, as a game that ended for too few players', () => {
		expect(drawUnder(true, { podium: false })).not.toContain('class="share');
		expect(drawUnder(true, { podium: false, trophy: false })).not.toContain('class="share');
	});

	it('stands under the ranking where the game hands its own result, podium or not', () => {
		for (const podium of [false, true]) {
			const html = drawUnder(true, {
				podium,
				trophy: false,
				shared: () => night,
				children: snippet('<p class="words">The words</p>'),
			});
			expect(html.match(/class="share/g)).toHaveLength(1);
			const order = ['class="rows', 'class="share', 'class="words', 'class="lobby'];
			const at = order.map((mark) => html.indexOf(mark));
			expect(at.every((index) => index >= 0)).toBe(true);
			expect(at).toEqual([...at].sort((a, b) => a - b));
		}
		expect(drawUnder(false, { shared: () => night })).not.toContain('class="share');
	});
});
