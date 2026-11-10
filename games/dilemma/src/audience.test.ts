// Dilemma with an audience, drawn to HTML in English and Spanish through the game's screen: someone in
// the audience gets the seat's halves to vote on as a player does, and changes their vote as a
// player changes their pick; at the reveal, their own vote ringed, never the seat's, with a line of
// no points; and the seat named as theirs. Everyone gets the audience's line under the reveal, by its
// side's words, only once the room says it, and the audience's top under the game's end. As a round
// of the Zapping, alike.
import { namesOf, placeFocus, type GameSnapshot, type GameTranslate } from '@partydita/game-kit';
import {
	AUDIENCE_SEAT,
	DILEMMA_POINTS,
	type DilemmaPhaseViews,
	type DilemmaSide,
} from '@partydita/protocol';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import {
	ANA,
	AUDIENCE_VIEWS,
	audienceSnapshotOf,
	BETO,
	contextOf,
	crowdOf,
	kit,
	snapshotOf,
	translatorOf,
	VIEWS,
} from './fixtures';
import Game from './Game.svelte';
import type { DuelLayout } from './layout';
import Choose from './phases/Choose.svelte';
import Reveal from './phases/Reveal.svelte';
import type { Play } from './play';
import { screenOf } from './screen';
import { en } from './texts/en';
import { es } from './texts/es';

const LANGUAGES = [
	['English', translatorOf(en), en],
	['Spanish', translatorOf(es), es],
] as const;

const TALL: DuelLayout = { sideBySide: false, low: false, tight: false };

/** The screen's HTML, without the markers Svelte leaves for hydration. */
const draw = (room: GameSnapshot, t: GameTranslate<typeof en>): string =>
	render(Game, { props: { context: contextOf(room, t) } }).body.replace(/<!--.*?-->/g, '');

/** What the game's root hands a phase on the screen of `room`, with `voted` kept as their vote. */
function playOf(room: GameSnapshot, t: GameTranslate<typeof en>, voted: DilemmaSide | null): Play {
	const screen = screenOf(room);
	return {
		t,
		kit,
		clock: { now: () => 0 },
		you: screen.you,
		seatOf: (id) => screen.seats.get(id),
		...namesOf(kit, () => screen),
		send: () => {},
		vote: () => {},
		votedOn: () => voted,
		claimBack: () => () => {},
	};
}

/** The pick on its own, as someone in the audience, with `voted` kept as their vote. */
function choose(voted: DilemmaSide | null, t: GameTranslate<typeof en>): string {
	const room = audienceSnapshotOf('choose');
	return render(Choose, {
		props: {
			view: AUDIENCE_VIEWS.choose as unknown as DilemmaPhaseViews['choose'],
			play: playOf(room, t, voted),
			screen: screenOf(room),
			layout: TALL,
			said: undefined,
			heard: null,
			focus: placeFocus('data-half'),
		},
	}).body.replace(/<!--.*?-->/g, '');
}

/** The reveal on its own, as someone in the audience, with `voted` kept as their vote. */
function reveal(voted: DilemmaSide | null, t: GameTranslate<typeof en>): string {
	const room = audienceSnapshotOf('reveal');
	const view = screenOf(room).game?.view as DilemmaPhaseViews['reveal'];
	return render(Reveal, {
		props: { view, play: playOf(room, t, voted), watching: false, member: { voted }, layout: TALL },
	}).body.replace(/<!--.*?-->/g, '');
}

/** Each half, by its side: whether a press picks it, and how it looks. */
const halvesOf = (html: string): { button: boolean; look: string }[] =>
	[...html.matchAll(/<(button|div)([^>]*class="half [^"]*"[^>]*)>/g)].map(
		([, tag, attributes = '']) => ({
			button: tag === 'button' && !/aria-disabled="true"/.test(attributes),
			look: /class="half ([a-z]+)/.exec(attributes)?.[1] ?? '',
		}),
	);

/** The audience's line, as it reads, or undefined where it doesn't show. */
const audienceLineOf = (html: string): string | undefined =>
	/<p class="line[^"]*">[\s\S]*?<span class="words[^"]*">\s*([^<]*?)\s*<\/span>/.exec(html)?.[1];

/** The player's own line, or undefined where there's none. */
const lineOf = (html: string): { text: string; gained: boolean } | undefined => {
	const found = /<p class="line([^"]*)" role="status">([^<]*)<\/p>/.exec(html);
	return found === null
		? undefined
		: { text: (found[2] ?? '').trim(), gained: /\bgained\b/.test(found[1] ?? '') };
};

const CROWD = /class="crowd[\s"]/g;

/** The header's points chip, as it reads. */
const chipOf = (html: string): string | undefined =>
	/<button[^>]*class="chip[^"]*"[^>]*>[\s\S]*?<span class="label[^"]*">([\s\S]*?)<\/span>/
		.exec(html)?.[1]
		?.replace(/<[^>]+>/g, '')
		.trim();

describe('Dilemma in the audience', () => {
	describe.each(LANGUAGES)('in %s', (_, t, words) => {
		it('offers the seat’s halves to vote on, both open, with how a match scores', () => {
			const html = draw(audienceSnapshotOf('choose'), t);
			expect(halvesOf(html)).toEqual([
				{ button: true, look: 'open' },
				{ button: true, look: 'open' },
			]);
			expect(html).toContain(t('choose.score', { points: DILEMMA_POINTS.match }));
			expect(html).not.toContain(words.watching);
		});

		it('keeps the seat’s points off their own chip, so that none of its gains floats as theirs', () => {
			for (const phase of ['choose', 'reveal'] as const) {
				const html = draw(audienceSnapshotOf(phase), t);
				expect(chipOf(html), phase).toBe(kit('kit.scores'));
				expect(chipOf(draw(snapshotOf(phase), t)), phase).not.toBe(kit('kit.scores'));
			}
			// Everyone's points still name the seat as theirs.
			expect(draw(audienceSnapshotOf('game_over'), t)).toContain(
				kit('kit.you', { name: kit('scoreboard.audience') }),
			);
		});

		it('rings their vote, keeps the other side pressable to change it, and says they can', () => {
			const html = choose(1, t);
			expect(halvesOf(html)).toEqual([
				{ button: true, look: 'other' },
				{ button: true, look: 'mine' },
			]);
			expect(html).toContain(words['choose.yourPick']);
			expect(html).toContain(t('choose.change'));
		});

		it('says they watch, over halves they can’t press, until the seat sits', () => {
			const html = draw(audienceSnapshotOf('choose', { view: VIEWS.choose }), t);
			expect(html).toContain(words.watching);
			expect(halvesOf(html).every(({ button }) => !button)).toBe(true);
		});

		it('rings the member’s own vote at the reveal, never the seat’s, with no points', () => {
			// The seat picked pizza with Ana and Caro; this member voted tacos, with Beto.
			const tacos = reveal(1, t);
			expect(halvesOf(tacos).map(({ look }) => look)).toEqual(['open', 'mine']);
			expect(lineOf(tacos)).toEqual({ text: words['reveal.likeYouVoteOne'], gained: false });
			// With the seat: three at the table, the seat included, and no gain floats.
			const pizza = reveal(0, t);
			expect(halvesOf(pizza).map(({ look }) => look)).toEqual(['mine', 'open']);
			expect(lineOf(pizza)).toEqual({ text: t('reveal.likeYouVote', { count: 3 }), gained: false });
			expect(pizza).not.toMatch(/\+\d/);
			expect(lineOf(reveal(null, t))?.text).toBe(words['reveal.none']);
		});

		it('draws the seat as its crowd among who picked its side, and names it as theirs', () => {
			const html = draw(audienceSnapshotOf('reveal'), t);
			expect(html.match(CROWD)).toHaveLength(2);
			const over = draw(audienceSnapshotOf('game_over'), t);
			expect(over).toContain(kit('kit.you', { name: kit('scoreboard.audience') }));
			expect(over).toContain('class="audience');
		});

		it('plays alike as a round of the Zapping', () => {
			const round = (phase: 'choose' | 'reveal'): GameSnapshot => ({
				...audienceSnapshotOf(phase),
				asRound: true,
			});
			expect(halvesOf(draw(round('choose'), t)).every(({ button }) => button)).toBe(true);
			expect(audienceLineOf(draw(round('reveal'), t))).toBe(
				kit('kit.audienceLine', { option: 'Pizza forever', percent: 64 }),
			);
		});
	});
});

describe('the audience’s line', () => {
	const t = LANGUAGES[0][1];

	/** The reveal as `you` sees it, with the room's audience as `crowd`. */
	const revealFor = (you: string, crowd = crowdOf()): string =>
		draw({ ...snapshotOf('reveal', { you, view: AUDIENCE_VIEWS.reveal }), crowd }, t);

	it('shows to everyone under the halves, by its side’s words, before the player’s line', () => {
		for (const you of [ANA, BETO, AUDIENCE_SEAT]) {
			const html = revealFor(you);
			expect(audienceLineOf(html), you).toBe(
				kit('kit.audienceLine', { option: 'Pizza forever', percent: 64 }),
			);
			expect(html.indexOf('class="line'), you).toBeGreaterThan(html.lastIndexOf('class="half'));
		}
		const html = revealFor(BETO);
		expect(html.indexOf('<p class="line svelte')).toBeLessThan(html.indexOf('role="status"'));
	});

	it('shows to someone in the audience too', () => {
		expect(audienceLineOf(draw(audienceSnapshotOf('reveal'), LANGUAGES[1][1]))).toBe(
			kit('kit.audienceLine', { option: 'Pizza forever', percent: 64 }),
		);
	});

	it('names the other side by its words where the audience voted it', () => {
		const last = { game: 'dilemma', key: '3', counts: [9, 16], value: 1 };
		expect(audienceLineOf(revealFor(BETO, crowdOf({ last })))).toBe(
			kit('kit.audienceLine', { option: 'Tacos forever', percent: 64 }),
		);
	});

	it('shows nothing while the room holds the vote back, for another dilemma or another game', () => {
		const last = crowdOf().last;
		if (last === null) throw new Error('the crowd’s last vote is missing');
		expect(audienceLineOf(revealFor(BETO, crowdOf({ last: null })))).toBeUndefined();
		expect(
			audienceLineOf(revealFor(BETO, crowdOf({ last: { ...last, key: '2' } }))),
		).toBeUndefined();
		expect(
			audienceLineOf(revealFor(BETO, crowdOf({ last: { ...last, game: 'quiz' } }))),
		).toBeUndefined();
		expect(audienceLineOf(draw(snapshotOf('reveal'), t))).toBeUndefined();
	});

	it('never shows while the dilemma is picked', () => {
		const html = draw(
			{ ...snapshotOf('choose', { view: AUDIENCE_VIEWS.choose }), crowd: crowdOf() },
			t,
		);
		expect(audienceLineOf(html)).toBeUndefined();
	});
});
