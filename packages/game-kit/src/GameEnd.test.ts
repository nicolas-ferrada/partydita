// Every game's end, drawn to HTML: the podium of the best three who scored, with their faces and the
// first place's trophy, the game's headline and the line under it, or game-kit's words for a game that
// ended early, everyone ranked on a card with what the game adds to each row, what the game adds
// under them, "Share" where the app offers it and there's something to share, the host's way back
// now, as the screen's main action, when the room goes back to the lobby, and the app's family card
// after all of them.
import { translator } from '@partydita/core';
import { createRawSnippet } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import type { GameSeat } from './context';
import type { FamilyCard } from './family';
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
	character: { body: 'pink', accessory: 'none', accent: 'pink' },
	bot: false,
	away: false,
}));

const NOW = 1_000_000;

const TIED = { 'p-ana': 15, 'p-beto': 15, 'p-caro': 6, 'p-dani': 4 };

/** Beto's end, Ana and Beto tied at the top, with whatever `extra` changes. */
const propsOf = (extra: object = {}) => ({
	kit,
	clock: { now: () => NOW },
	deadline: NOW + 17_000,
	standings: standingsOf(TIED, IDS),
	headline: 'Ana and Beto win!',
	seatOf: (id: string) => SEATS.find((seat) => seat.id === id),
	nameOf: (id: string) => NAMES[id] ?? id,
	labelOf: (id: string) => (id === 'p-beto' ? kit('kit.you', { name: 'Beto' }) : (NAMES[id] ?? id)),
	leading: false,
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

/** The podium's HTML, or '' where none stands. */
const podiumOf = (html: string): string =>
	/<div class="podium[^"]*"[^>]*>[\s\S]*?(?=<p class="headline|<ol class="rows)/.exec(html)?.[0] ??
	'';

/** Where each mark first shows in `html`, every one of them there. */
const orderOf = (html: string, marks: readonly string[]): number[] => {
	const at = marks.map((mark) => html.indexOf(mark));
	expect(at.every((index) => index >= 0)).toBe(true);
	return at;
};

const sorted = (at: readonly number[]): number[] => [...at].sort((a, b) => a - b);

const snippet = (html: string) => createRawSnippet(() => ({ render: () => html }));

describe('GameEnd', () => {
	it('stands the top three on the podium by their names, a tie sharing the first place', () => {
		expect(stepsOf(draw())).toEqual([
			`Beto ${kit('kit.points', { count: 15 })} 1`,
			`Ana ${kit('kit.points', { count: 15 })} 1`,
			`Caro ${kit('kit.points', { count: 6 })} 3`,
		]);
	});

	it('draws each one’s face on the podium, and the trophy on every first place alone', () => {
		const podium = podiumOf(draw());
		expect(podium.match(/class="face[\s"]/g)).toHaveLength(3);
		expect(podium.match(/class="trophy[\s"]/g)).toHaveLength(2);
		const alone = podiumOf(draw({ standings: standingsOf({ ...TIED, 'p-ana': 16 }, IDS) }));
		expect(alone.match(/class="trophy[\s"]/g)).toHaveLength(1);
	});

	it('leaves the podium to screen readers’ ranking, which says it all', () => {
		expect(draw()).toMatch(/<div class="podium[^"]*" aria-hidden="true">/);
	});

	it('stands only who scored, one step for one alone, and no podium where nobody scored', () => {
		const one = draw({ standings: standingsOf({ 'p-ana': 0, 'p-beto': 7, 'p-caro': 0 }, IDS) });
		expect(stepsOf(one)).toEqual([`Beto ${kit('kit.points', { count: 7 })} 1`]);
		const none = draw({ standings: standingsOf({ 'p-ana': 0, 'p-beto': 0 }, IDS) });
		expect(none).not.toContain('class="podium');
		// The headline opens it, with no room over it.
		expect(none).toMatch(/<p class="headline top[\s"][^>]*role="status">Ana and Beto win!<\/p>/);
		expect(draw()).not.toContain('class="headline top');
		expect(rowsOf(none)).toHaveLength(2);
	});

	it('ranks everyone with their place, as the list names them, and their points, on a card', () => {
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

	it('adds what the game adds to each one’s row before their points, given their standing', () => {
		const more = createRawSnippet((standing: () => { id: string; place: number }) => ({
			render: () => `<span class="mine">#${standing().place} ${standing().id}</span>`,
		}));
		const rows = rowsOf(draw({ more }));
		expect(rows[0]).toBe(`1. Ana #1 p-ana ${kit('kit.points', { count: 15 })}`);
		expect(rows[3]).toBe(`4. Dani #4 p-dani ${kit('kit.points', { count: 4 })}`);
	});

	it('names one who left whom the ranking keeps by their initial, as one with no seat', () => {
		const html = draw({
			seatOf: (id: string) => SEATS.find((seat) => seat.id === id && id !== 'p-dani'),
		});
		const dani = /<li[^>]*>((?:(?!<\/li>)[\s\S])*Dani(?:(?!<\/li>)[\s\S])*)<\/li>/.exec(html)?.[1];
		expect(dani).toContain('data-initial="D"');
	});

	it('says the game’s headline as a status, and the line under it where the game has one', () => {
		const html = draw({ detail: 'More unique answers broke the tie' });
		expect(html).toMatch(/<p class="headline[^"]*" role="status">Ana and Beto win!<\/p>/);
		expect(html).toMatch(/<p class="detail[^"]*">More unique answers broke the tie<\/p>/);
		const none = draw({ headline: null });
		expect(none).not.toContain('role="status"');
		expect(none).not.toContain('class="detail');
	});

	it('says a game ended for too few players in its own words, with no number, over the podium of whoever scored', () => {
		const html = draw({
			early: true,
			detail: 'More unique answers broke the tie',
			standings: standingsOf({ 'p-beto': 7 }, IDS),
		});
		expect(html).toMatch(
			new RegExp(`<p class="headline[^"]*" role="status">${kit('kit.notEnough')}</p>`),
		);
		expect(html).not.toContain('Ana and Beto win!');
		expect(html).not.toContain('class="detail');
		expect(stepsOf(html)).toEqual([`Beto ${kit('kit.points', { count: 7 })} 1`]);
	});

	it('puts what the game adds under the ranking, then the actions, when, and its note at the foot', () => {
		const html = draw({
			children: snippet('<p class="words">The words</p>'),
			note: snippet('<p class="note">Not sent</p>'),
			leading: true,
		});
		const at = orderOf(html, [
			'class="podium',
			'class="headline',
			'class="rows',
			'class="words',
			'class="actions',
			'class="lobby',
			'class="note',
		]);
		expect(at).toEqual(sorted(at));
	});

	it('says when the room goes back to the lobby, by the phase’s deadline', () => {
		expect(draw()).toContain(kit('kit.lobbyIn', { seconds: 17 }));
		expect(draw({ deadline: null })).not.toContain('class="lobby');
	});

	it('gives the host “Back to the lobby”, the screen’s main action, off while it can’t be pressed, and no one else', () => {
		const back = new RegExp(
			`<button[^>]*class="button primary[^"]*"(?![^>]*disabled)[^>]*>\\s*${kit('kit.toLobby')}\\s*</button>`,
		);
		expect(draw({ leading: true })).toMatch(back);
		expect(draw()).not.toContain('<button');
		expect(draw({ leading: true, disabled: true })).toMatch(
			new RegExp(`<button[^>]*disabled[^>]*>\\s*${kit('kit.toLobby')}`),
		);
	});

	it('gives a host who only watches, as one who came in mid-game, no “Back to the lobby”', () => {
		expect(draw({ leading: true, watching: true })).not.toContain('<button');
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

	/** "Share", in the look `look`. */
	const shareIn = (look: string): RegExp =>
		new RegExp(`<button[^>]*class="button ${look}[^"]*"[^>]*>[\\s\\S]*?${kit('share.share')}`);

	it('stands among the actions where the app offers sharing, the main one for everyone but the host', () => {
		for (const extra of [{}, { watching: true }, { leading: true, watching: true }]) {
			const html = drawUnder(true, extra);
			expect(html).toMatch(shareIn('primary'));
			expect(html.match(new RegExp(kit('share.share'), 'g'))).toHaveLength(1);
			const at = orderOf(html, ['class="podium', 'class="rows', 'class="actions']);
			expect(at).toEqual(sorted(at));
		}
	});

	it('stands beside the host’s way back as the lesser action, before it', () => {
		const html = drawUnder(true, { leading: true });
		expect(html).toMatch(shareIn('secondary'));
		const at = orderOf(html, [kit('share.share'), kit('kit.toLobby')]);
		expect(at).toEqual(sorted(at));
	});

	it('stands nowhere the app doesn’t offer sharing', () => {
		expect(drawUnder(false)).not.toContain(kit('share.share'));
		expect(draw()).not.toContain(kit('share.share'));
	});

	it('stands nowhere for a game that ended early, nor where nobody scored and so nothing stands', () => {
		expect(drawUnder(true, { early: true })).not.toContain(kit('share.share'));
		const none = standingsOf({ 'p-ana': 0, 'p-beto': 0 }, IDS);
		expect(drawUnder(true, { standings: none })).not.toContain(kit('share.share'));
	});

	it('stands where the game hands its own result, podium or not', () => {
		const none = standingsOf({ 'p-ana': 0, 'p-beto': 0 }, IDS);
		for (const standings of [none, standingsOf(TIED, IDS)]) {
			const html = drawUnder(true, { standings, shared: () => night });
			expect(html.match(new RegExp(kit('share.share'), 'g'))).toHaveLength(1);
		}
		expect(drawUnder(false, { shared: () => night })).not.toContain(kit('share.share'));
	});

	it('says what the game names what it shares, where it does', () => {
		const html = drawUnder(true, { shared: () => night, shareLabel: 'Send it all' });
		expect(html).toMatch(/<button[^>]*class="button primary[^"]*"[^>]*>[\s\S]*?Send it all/);
		expect(html).not.toContain(kit('share.share'));
	});
});

describe('GameEnd’s “Play again”', () => {
	const again = () => Promise.resolve({ ok: true, answer: { t: 'ack', cid: 'cid-1' } } as const);

	/** The end under a frame that offers playing again, and sharing, or doesn't. */
	const drawUnder = (offered: boolean, extra: object = {}, shared = false): string =>
		render(ShareFixture, {
			props: {
				share: shared ? () => {} : undefined,
				again: offered ? again : undefined,
				end: propsOf(extra),
			},
		}).body.replace(/<!--.*?-->/g, '');

	/** A button, in the look `look`, saying `words`. */
	const buttonIn = (look: string, words: string): RegExp =>
		new RegExp(`<button[^>]*class="button ${look}[^"]*"[^>]*>[\\s\\S]*?${words}\\s*</button>`);

	it('stands for whoever leads the room’s flow with a seat, the screen’s main action, beside the way back', () => {
		const html = drawUnder(true, { leading: true });
		expect(html).toMatch(buttonIn('primary', kit('kit.again')));
		expect(html).toMatch(buttonIn('secondary', kit('kit.toLobby')));
		expect(html.match(/class="button primary/g)).toHaveLength(1);
	});

	it('stands last, after “Share” and the way back, both the lesser actions', () => {
		const html = drawUnder(true, { leading: true }, true);
		expect(html).toMatch(buttonIn('secondary', kit('share.share')));
		expect(html.match(/class="button primary/g)).toHaveLength(1);
		const at = orderOf(html, [kit('share.share'), kit('kit.toLobby'), kit('kit.again')]);
		expect(at).toEqual(sorted(at));
	});

	it('stands for no one who only watches, nor anyone who doesn’t lead, as everyone but the host', () => {
		for (const extra of [{}, { watching: true }, { leading: true, watching: true }]) {
			expect(drawUnder(true, extra)).not.toContain(kit('kit.again'));
		}
	});

	it('stands nowhere the app doesn’t offer it, the way back the main action there', () => {
		const html = drawUnder(false, { leading: true });
		expect(html).not.toContain(kit('kit.again'));
		expect(html).toMatch(buttonIn('primary', kit('kit.toLobby')));
		expect(draw({ leading: true })).not.toContain(kit('kit.again'));
	});

	it('stands nowhere after a game that ended for too few players', () => {
		expect(drawUnder(true, { leading: true, early: true })).not.toContain(kit('kit.again'));
	});

	it('is off while the way back is, as while the room opens again', () => {
		expect(drawUnder(true, { leading: true, disabled: true })).toMatch(
			new RegExp(`<button[^>]*disabled[^>]*>\\s*${kit('kit.again')}`),
		);
	});
});

describe('GameEnd’s family card', () => {
	const again = () => Promise.resolve({ ok: true, answer: { t: 'ack', cid: 'cid-1' } } as const);

	/** The app's family card, showing or not. */
	const cardOf = (shown: boolean): FamilyCard => ({
		subscribe(run) {
			run(shown);
			return () => {};
		},
		state: shown,
		go() {},
		close() {},
	});

	/** The end of a public room's game, under a frame that offers sharing, playing again and the card. */
	const drawUnder = (family: FamilyCard | undefined, extra: object = {}): string =>
		render(ShareFixture, {
			props: { share: () => {}, again, family, end: propsOf({ leading: true, ...extra }) },
		}).body.replace(/<!--.*?-->/g, '');

	it('stands right after the actions, before when the room goes back, while the app shows it', () => {
		const html = drawUnder(cardOf(true));
		expect(html).toContain(kit('family.invite'));
		const at = orderOf(html, [
			kit('share.share'),
			kit('kit.toLobby'),
			kit('kit.again'),
			kit('family.invite'),
			'class="lobby',
		]);
		expect(at).toEqual(sorted(at));
	});

	it('leaves “Play again” the screen’s one main action', () => {
		const html = drawUnder(cardOf(true));
		expect(html.match(/class="button primary/g)).toHaveLength(1);
		expect(html).toMatch(
			new RegExp(
				`<button[^>]*class="button primary[^"]*"[^>]*>\\s*${kit('kit.again')}\\s*</button>`,
			),
		);
	});

	it('stands nowhere while the app hides it, nor where it offers none', () => {
		expect(drawUnder(cardOf(false))).not.toContain(kit('family.invite'));
		expect(drawUnder(undefined)).not.toContain(kit('family.invite'));
		expect(draw({ leading: true })).not.toContain(kit('family.invite'));
	});

	it('stands for one with nothing else at the foot, as with no deadline and no action of theirs', () => {
		const html = render(ShareFixture, {
			props: { share: undefined, family: cardOf(true), end: propsOf({ deadline: null }) },
		}).body;
		expect(html).toContain(kit('family.invite'));
	});

	it('says its question to screen readers from a status there before it, wherever the app offers it', () => {
		const status = (html: string) =>
			/<p class="heard[^"]*" role="status">([^<]*)<\/p>/.exec(html)?.[1];
		expect(status(drawUnder(cardOf(true)))).toBe(kit('family.title'));
		expect(status(drawUnder(cardOf(false)))).toBe('');
		expect(status(drawUnder(undefined))).toBeUndefined();
	});
});
