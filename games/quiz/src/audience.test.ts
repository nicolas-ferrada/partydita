// Trivia with an audience, drawn to HTML in English and Spanish through the game's screen: someone in
// the audience gets the seat's options to vote on as a player does, every one open, in the seat's
// order; at the reveal, their own vote marked, never the seat's, with no points and no report; and
// the seat named as theirs. Everyone gets the audience's line under the reveal, by its option's
// words, the same on every screen, only once the room says it, and the audience's top under the game's
// end. As a round of the Zapping, alike. Their chip reads "Points" until the seat scores, and their
// vote, which the device keeps, comes back after a reload while the question is open.
import {
	keptVote,
	type GameMemory,
	type GameSnapshot,
	type GameTranslate,
} from '@partydita/game-kit';
import { AUDIENCE_SEAT, type QuizPhaseViews } from '@partydita/protocol';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import {
	ANA,
	AUDIENCE_VIEWS,
	audienceSnapshotOf,
	BETO,
	CARO,
	contextOf,
	crowdOf,
	kit,
	playOf,
	reportingOf,
	snapshotOf,
	translatorOf,
	VIEWS,
} from './fixtures';
import Game from './Game.svelte';
import { optionOrder } from './order';
import Question from './phases/Question.svelte';
import Reveal from './phases/Reveal.svelte';
import { screenOf } from './screen';
import { audienceQuestionOf } from './vote';
import { en } from './texts/en';
import { es } from './texts/es';

const LANGUAGES = [
	['English', translatorOf(en)],
	['Spanish', translatorOf(es)],
] as const;

/** The screen's HTML, the question's options open, without the markers Svelte leaves. */
const draw = (room: GameSnapshot, t: GameTranslate<typeof en>): string =>
	render(Game, { props: { context: contextOf(room, t) } }).body.replace(/<!--.*?-->/g, '');

/** The view of `phase` as someone in the audience's screen reads it. */
function viewIn<Phase extends 'question' | 'reveal'>(
	phase: Phase,
	room: GameSnapshot = audienceSnapshotOf(phase),
): QuizPhaseViews[Phase] {
	const game = screenOf(room).game;
	if (game?.phase !== phase) throw new Error(`no ${phase}`);
	return game.view as QuizPhaseViews[Phase];
}

/** The reveal on its own, as the root hands it down, where the screen kept `voted` as their vote. */
const revealWith = (voted: number | null, t: GameTranslate<typeof en>): string =>
	render(Reveal, {
		props: {
			view: viewIn('reveal'),
			screen: screenOf(audienceSnapshotOf('reveal')),
			play: { ...playOf(t), you: AUDIENCE_SEAT, votedOn: () => voted },
			reporting: reportingOf(),
		},
	}).body.replace(/<!--.*?-->/g, '');

/** The question on its own, as the root hands it down, where the screen kept `voted` as their vote. */
const questionWith = (
	voted: number | null,
	t: GameTranslate<typeof en>,
	{
		sending = false,
		live = true,
		reading = false,
	}: { sending?: boolean; live?: boolean; reading?: boolean } = {},
): string =>
	render(Question, {
		props: {
			view: viewIn('question'),
			screen: screenOf(audienceSnapshotOf('question', { live })),
			play: { ...playOf(t), you: AUDIENCE_SEAT, votedOn: () => voted },
			reading,
			said: undefined,
			heard: null,
			sending,
		},
	}).body.replace(/<!--.*?-->/g, '');

/**
 * Each option's tile, in its place's order: whether it's a button a press reaches, its look, the
 * ring out of its edge by its tone, or '' where it has none, and what a screen reader hears.
 */
const tilesOf = (html: string): { button: boolean; look: string; ring: string; label: string }[] =>
	html
		.split(/(?=<(?:button|div) [^>]*\bclass="tile\b)/)
		.slice(1)
		.map((tile) => {
			const [, tag = '', attributes = '', fill = ''] =
				/^<(button|div) ([^>]*)>\s*<span class="fill([^"]*)"/.exec(tile) ?? [];
			const ring = /<span class="ring (\w+)/.exec(tile)?.[1] ?? '';
			return {
				button: tag === 'button' && /aria-disabled="false"/.test(attributes),
				look: ring === 'selected' ? 'mine' : /\bfaded\b/.test(fill) ? 'faded' : 'open',
				ring,
				label: /aria-label="([^"]*)"/.exec(attributes)?.[1] ?? '',
			};
		});

/** The audience's line under the reveal, as it reads, or undefined where it doesn't show. */
const lineOf = (html: string): string | undefined =>
	/<p class="line[^"]*">[\s\S]*?<span class="words[^"]*">\s*([^<]*?)\s*<\/span>/.exec(html)?.[1];

// The lines a vote says under the options: "Answer sent", and that it can change.
const SENT =
	/<p class="sent\b[^"]*" role="status">\s*<span class="said\b([^"]*)">([\s\S]*?)<\/span>\s*<\/p>/;
const CHANGE = /<p class="change\b([^"]*)">([\s\S]*?)<\/p>/;

/** The lines a vote says, as they're drawn: each said, its place kept unseen, or not there. */
function linesOf(html: string, t: GameTranslate<typeof en>): { sent: string; change: string } {
	const said = (line: RegExp, words: string): string => {
		const [, classes = '', inner = ''] = line.exec(html) ?? [];
		if (!inner.includes(words)) return 'none';
		return /\bunseen\b/.test(classes) ? 'unseen' : 'said';
	};
	return { sent: said(SENT, t('question.sent')), change: said(CHANGE, t('question.change')) };
}

/** The lines' markup, said or kept unseen alike, to tell that they take the same place either way. */
const linesPlaceOf = (html: string): string[] =>
	[SENT, CHANGE].map((line) => (line.exec(html)?.[0] ?? '').replace(/ unseen\b/g, ''));

/** How the player did, as it reads, or undefined where it doesn't show. */
const saidOf = (html: string): string | undefined =>
	/<p class="said[^"]*" role="status">\s*([^<]*?)\s*<\/p>/.exec(html)?.[1];

/** The audience's line as the tests' game-kit texts say it, for the seat's Canberra, 16 of 25. */
const CANBERRA_LINE = kit('kit.audienceLine', {
	option: AUDIENCE_VIEWS.reveal.question.options[1] ?? '',
	percent: 64,
});

const FLAG = /<button[^>]*class="flag/;
const CROWD = /class="crowd[\s"]/g;

/** The header's points chip, as it reads. */
const chipOf = (html: string): string | undefined =>
	/<button[^>]*class="chip[^"]*"[^>]*>[\s\S]*?<span class="label[^"]*">([\s\S]*?)<\/span>/
		.exec(html)?.[1]
		?.replace(/<[^>]+>/g, '')
		.trim();

describe('Trivia in the audience', () => {
	describe.each(LANGUAGES)('in %s', (_, t) => {
		it('offers the seat’s options to vote on, every one open, in the seat’s order', () => {
			const html = draw(audienceSnapshotOf('question'), t);
			const tiles = tilesOf(html);
			expect(tiles).toHaveLength(4);
			expect(tiles.every(({ button, look }) => button && look === 'open')).toBe(true);
			const options = VIEWS.question.question.options;
			expect(tiles.map(({ label }) => label.replace(/^kit\.option \w /, ''))).toEqual(
				optionOrder(AUDIENCE_SEAT, 3, 4).map((option) => options[option]),
			);
			expect(html).not.toContain(t('watching'));
			expect(linesOf(html, t)).toEqual({ sent: 'unseen', change: 'unseen' });
		});

		it('reads “Points” on their chip until the seat scores, then the seat’s total', () => {
			for (const phase of ['question', 'reveal'] as const) {
				const scores = { ...AUDIENCE_VIEWS[phase].scores, [AUDIENCE_SEAT]: 0 };
				const none = audienceSnapshotOf(phase, { view: { ...AUDIENCE_VIEWS[phase], scores } });
				expect(chipOf(draw(none, t)), phase).toBe(kit('kit.scores'));
				const total = AUDIENCE_VIEWS[phase].scores[AUDIENCE_SEAT];
				expect(chipOf(draw(audienceSnapshotOf(phase), t)), phase).toBe(
					t('points', { count: total }),
				);
			}
			// Before the seat sits, it has none.
			expect(chipOf(draw(audienceSnapshotOf('question', { view: VIEWS.question }), t))).toBe(
				kit('kit.scores'),
			);
			// Everyone's points still name the seat as theirs.
			expect(draw(audienceSnapshotOf('game_over'), t)).toContain(
				kit('kit.you', { name: kit('scoreboard.audience') }),
			);
		});

		it('rings their vote, keeps every other option open to change it, and says they can', () => {
			const place = optionOrder(AUDIENCE_SEAT, 3, 4).indexOf(2);
			const html = questionWith(2, t);
			const tiles = tilesOf(html);
			expect(tiles.map(({ look }) => look)).toEqual(
				[0, 1, 2, 3].map((at) => (at === place ? 'mine' : 'open')),
			);
			// The one already theirs takes no press; any other does.
			expect(tiles.map(({ button }) => button)).toEqual([0, 1, 2, 3].map((at) => at !== place));
			expect(linesOf(html, t)).toEqual({ sent: 'said', change: 'said' });
			// While it's on its way, it shows at once, without "Answer sent".
			const sending = questionWith(2, t, { sending: true });
			expect(tilesOf(sending)[place]?.look).toBe('mine');
			expect(linesOf(sending, t)).toEqual({ sent: 'unseen', change: 'said' });
			// While the room opens again, nothing can be pressed, and the vote stays.
			const away = tilesOf(questionWith(2, t, { live: false }));
			expect(away.every(({ button }) => !button)).toBe(true);
			expect(away[place]?.look).toBe('mine');
		});

		it('keeps the place of what a vote says from the question’s first showing, unseen until it’s said, so that nothing moves as it comes or changes', () => {
			const reading = questionWith(null, t, { reading: true });
			const open = questionWith(null, t);
			const voted = questionWith(2, t);
			const changing = questionWith(1, t, { sending: true });
			expect([reading, open, voted, changing].map((html) => linesOf(html, t))).toEqual([
				{ sent: 'unseen', change: 'unseen' },
				{ sent: 'unseen', change: 'unseen' },
				{ sent: 'said', change: 'said' },
				{ sent: 'unseen', change: 'said' },
			]);
			for (const html of [reading, open, changing]) {
				expect(linesPlaceOf(html)).toEqual(linesPlaceOf(voted));
			}
		});

		it('says they watch, over options they can’t press, until the seat sits', () => {
			const html = draw(audienceSnapshotOf('question', { view: VIEWS.question }), t);
			expect(html).toContain(t('watching'));
			expect(tilesOf(html).every(({ button }) => !button)).toBe(true);
			expect(linesOf(html, t)).toEqual({ sent: 'none', change: 'none' });
		});

		it('marks the member’s own vote at the reveal, never the seat’s, with no points', () => {
			// The seat answered Canberra, the right one; this member voted Sydney.
			const wrong = revealWith(0, t);
			const tiles = tilesOf(wrong);
			const place = optionOrder(AUDIENCE_SEAT, 3, 4);
			expect(tiles[place.indexOf(0)]?.ring).toBe('danger');
			expect(tiles[place.indexOf(1)]?.ring).toBe('success');
			expect(tiles.filter(({ ring }) => ring === 'danger')).toHaveLength(1);
			expect(saidOf(wrong)).toBe(t('reveal.wrong'));
			// Right, as the seat: "Correct!", and no gain floats, since the seat's 910 aren't theirs.
			const right = revealWith(1, t);
			expect(tilesOf(right).filter(({ ring }) => ring === 'danger')).toEqual([]);
			expect(saidOf(right)).toBe(t('reveal.rightVote'));
			expect(right).not.toContain(t('reveal.right', { points: 910 }));
			expect(saidOf(revealWith(null, t))).toBe(t('reveal.none'));
		});

		it('names the seat as theirs, draws its crowd, and offers no report', () => {
			const html = draw(audienceSnapshotOf('reveal'), t);
			expect(html).toContain(kit('kit.you', { name: kit('scoreboard.audience') }));
			// Among who picked Canberra, and in the ranking.
			expect(html.match(CROWD)?.length).toBeGreaterThanOrEqual(2);
			expect(html).not.toMatch(FLAG);
			const over = draw(audienceSnapshotOf('game_over'), t);
			expect(over).toContain(kit('kit.you', { name: kit('scoreboard.audience') }));
			expect(over).toContain('class="audience');
			expect(over).not.toMatch(FLAG);
		});

		it('plays alike as a round of the Zapping', () => {
			const round = (phase: 'question' | 'reveal'): GameSnapshot => ({
				...audienceSnapshotOf(phase),
				asRound: true,
			});
			const tiles = tilesOf(draw(round('question'), t));
			expect(tiles.every(({ button, look }) => button && look === 'open')).toBe(true);
			expect(lineOf(draw(round('reveal'), t))).toBe(CANBERRA_LINE);
		});
	});
});

describe('the audience’s line', () => {
	/** The reveal as `you` sees it, with the room's audience as `crowd`. */
	const revealFor = (you: string, crowd = crowdOf(), t = LANGUAGES[0][1]): string =>
		draw({ ...snapshotOf('reveal', { you, view: AUDIENCE_VIEWS.reveal }), crowd }, t);

	it('shows to everyone under the options, by its option’s words, whatever the order on screen', () => {
		for (const you of [ANA, BETO, CARO, AUDIENCE_SEAT]) {
			const html = revealFor(you);
			expect(lineOf(html), you).toBe(CANBERRA_LINE);
			expect(html.indexOf('class="line'), you).toBeGreaterThan(html.lastIndexOf('class="tile'));
		}
		// Each player's order is their own, so a letter would name another place on each screen.
		const places = [ANA, BETO, CARO].map((you) => optionOrder(you, 3, 4).indexOf(1));
		expect(new Set(places).size).toBeGreaterThan(1);
	});

	it('names the option’s words in the question’s language, in each language', () => {
		const { question } = AUDIENCE_VIEWS.reveal;
		for (const [language, t] of LANGUAGES) {
			// The question in the room's content language, as the view brings it.
			const options = question.options.map((words) =>
				language === 'Spanish' ? `[es] ${words}` : words,
			);
			const view = { ...AUDIENCE_VIEWS.reveal, question: { ...question, options } };
			for (const room of [
				{ ...snapshotOf('reveal', { view }), crowd: crowdOf() },
				audienceSnapshotOf('reveal', { view }),
			]) {
				const said = lineOf(draw(room, t));
				expect(said, `${language} ${room.you}`).toBe(
					kit('kit.audienceLine', { option: options[1] ?? '', percent: 64 }),
				);
				expect(said, language).not.toMatch(/kit\.audienceLine [A-D] /);
			}
		}
	});

	it('shows to someone in the audience too', () => {
		expect(lineOf(draw(audienceSnapshotOf('reveal'), LANGUAGES[1][1]))).toBe(CANBERRA_LINE);
	});

	it('shows nothing while the room holds the vote back, for another question or another game', () => {
		const last = crowdOf().last;
		expect(lineOf(revealFor(BETO, crowdOf({ last: null })))).toBeUndefined();
		if (last === null) throw new Error('the crowd’s last vote is missing');
		expect(lineOf(revealFor(BETO, crowdOf({ last: { ...last, key: '2' } })))).toBeUndefined();
		expect(
			lineOf(revealFor(BETO, crowdOf({ last: { ...last, game: 'dilemma' } }))),
		).toBeUndefined();
		expect(lineOf(draw(snapshotOf('reveal'), LANGUAGES[0][1]))).toBeUndefined();
	});

	it('never shows while the question is open', () => {
		const html = draw(
			{ ...snapshotOf('question', { view: AUDIENCE_VIEWS.question }), crowd: crowdOf() },
			LANGUAGES[0][1],
		);
		expect(lineOf(html)).toBeUndefined();
	});
});

describe('the audience’s vote, kept on the device', () => {
	const t = LANGUAGES[0][1];

	/** A memory that keeps what it's given, as a device's storage. */
	function memoryOf(): GameMemory & { readonly held: Map<string, string> } {
		const held = new Map<string, string>();
		return { held, get: (key) => held.get(key), set: (key, value) => void held.set(key, value) };
	}

	/** The screen after a reload, the device's game-kit memory `kitMemory`. */
	const reloaded = (room: GameSnapshot, kitMemory: GameMemory): string =>
		render(Game, { props: { context: contextOf(room, t, { kitMemory }) } }).body.replace(
			/<!--.*?-->/g,
			'',
		);

	/** The place on the screen of someone in the audience where `option` shows. */
	const placeOf = (option: number): number => optionOrder(AUDIENCE_SEAT, 3, 4).indexOf(option);

	it('rings the vote the device kept on the question, as after a reload', () => {
		const room = audienceSnapshotOf('question');
		const question = audienceQuestionOf(screenOf(room));
		if (question === null) throw new Error('no question to vote on');
		const memory = memoryOf();
		keptVote(memory).keep(question, 2);
		const html = reloaded(room, memory);
		expect(tilesOf(html).map(({ look }) => look)).toEqual(
			[0, 1, 2, 3].map((at) => (at === placeOf(2) ? 'mine' : 'open')),
		);
		expect(linesOf(html, t).sent).toBe('said');
	});

	it('rings none kept on another question, of another game, or none of its options', () => {
		const room = audienceSnapshotOf('question');
		const question = audienceQuestionOf(screenOf(room));
		if (question === null) throw new Error('no question to vote on');
		for (const [on, choice] of [
			[{ ...question, key: `4@${VIEWS.question.opensAt}` }, 2],
			[{ ...question, key: `3@${VIEWS.question.opensAt + 60_000}` }, 2],
			[{ ...question, game: 'dilemma' }, 1],
			[question, 7],
			[question, 'p-dani'],
		] as const) {
			const memory = memoryOf();
			keptVote(memory).keep(on, choice);
			const html = reloaded(room, memory);
			expect(tilesOf(html).every(({ look }) => look === 'open')).toBe(true);
		}
	});

	it('has the question to keep it on only while it’s open, and only in the audience', () => {
		expect(audienceQuestionOf(screenOf(audienceSnapshotOf('question')))).toEqual({
			game: 'quiz',
			key: `${VIEWS.question.index}@${VIEWS.question.opensAt}`,
		});
		for (const phase of ['reveal', 'game_over'] as const) {
			expect(audienceQuestionOf(screenOf(audienceSnapshotOf(phase))), phase).toBeNull();
		}
		expect(audienceQuestionOf(screenOf(snapshotOf('question')))).toBeNull();
	});
});
