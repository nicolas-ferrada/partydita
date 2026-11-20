// The game's screen drawn to HTML, in every phase, in English and Spanish, as one who plays, the
// host and one who watches, as the production client frames it: the question's number or that the
// game is over, the question's category on its own line, the points as the game words them, and the
// timer, which counts to when the options open, then to when answering closes.
import type { GameSnapshot, GameTranslate } from '@partydita/game-kit';
import { QUIZ_PHASES, type QuizPhase } from '@partydita/protocol';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import {
	ANA,
	BETO,
	CLOSES_AT,
	contextOf,
	kit,
	OPENS_AT,
	snapshotOf,
	translatorOf,
	VIEWS,
	ZOE,
} from './fixtures';
import Game from './Game.svelte';
import { en } from './texts/en';
import { es } from './texts/es';

const LANGUAGES = { en: translatorOf(en), es: translatorOf(es) } as const;
const t = LANGUAGES.en;

/** The screen's HTML at `now` on the server's clock, without the markers Svelte leaves. */
const draw = (
	room: GameSnapshot,
	{ texts = t, now }: { texts?: GameTranslate<typeof en>; now?: number | null } = {},
): string =>
	render(Game, { props: { context: contextOf(room, texts, { now }) } }).body.replace(
		/<!--.*?-->/g,
		'',
	);

/** The header's title as it reads. */
const titleOf = (html: string): string =>
	(/<h2 class="title[^"]*">([\s\S]*?)<\/h2>/.exec(html)?.[1] ?? '').trim();

/** The category's line under the title's row, by its words, or undefined for none. */
const categoryOf = (html: string): string | undefined =>
	/<p class="category[^"]*">[\s\S]*?<span class="name[^"]*">([^<]*)<\/span>/.exec(html)?.[1];

/** The timer as it reads: its seconds left, and whether it's urgent; or undefined for none. */
function timerOf(html: string): { seconds: number; urgent: boolean } | undefined {
	const timer =
		/<span class="([^"]*timer[^"]*)" role="timer" aria-label="kit\.secondsLeft (\d+)"/.exec(html);
	if (!timer) return undefined;
	return { seconds: Number(timer[2]), urgent: /\burgent\b/.test(timer[1] ?? '') };
}

/** Each phase's title as the header says it, in each language. */
const TITLES = {
	en: { question: 'Question 4/10', reveal: 'Question 4/10', game_over: 'Game over' },
	es: { question: 'Pregunta 4/10', reveal: 'Pregunta 4/10', game_over: 'Fin de la partida' },
} as const satisfies Record<keyof typeof LANGUAGES, Record<QuizPhase, string>>;

describe('Game', () => {
	it('frames every phase under its title and the player’s points, in each language', () => {
		for (const [language, texts] of Object.entries(LANGUAGES) as [
			keyof typeof LANGUAGES,
			GameTranslate<typeof en>,
		][]) {
			for (const phase of QUIZ_PHASES) {
				const html = draw(snapshotOf(phase), { texts });
				const at = `${language} ${phase}`;
				expect(titleOf(html), at).toBe(TITLES[language][phase]);
				expect(html, at).toContain(texts('points', { count: VIEWS[phase].scores[BETO] }));
				expect(html, at).toContain(`aria-label="${kit('kit.rules')}"`);
				expect(html, at).not.toContain(texts('unknown'));
			}
		}
	});

	it('shows the question’s category on its own line, with its icon, until the game is over', () => {
		for (const phase of ['question', 'reveal'] as const) {
			const html = draw(snapshotOf(phase));
			expect(categoryOf(html), phase).toBe(VIEWS[phase].question.catName);
			expect(html, phase).toMatch(/<p class="category[^"]*">[\s\S]*?<svg/);
		}
		expect(categoryOf(draw(snapshotOf('game_over')))).toBeUndefined();
	});

	it('shows the question’s category as the view names it, one this app doesn’t know too', () => {
		const view = {
			...VIEWS.question,
			question: { ...VIEWS.question.question, cat: 'cooking', catName: 'Cocina' },
		};
		expect(categoryOf(draw(snapshotOf('question', { view })))).toBe('Cocina');
	});

	it('counts to when the options open while the question is read, never urgent', () => {
		expect(timerOf(draw(snapshotOf('question'), { now: OPENS_AT - 3_000 }))).toEqual({
			seconds: 3,
			urgent: false,
		});
		expect(timerOf(draw(snapshotOf('question'), { now: OPENS_AT - 1_000 }))).toEqual({
			seconds: 1,
			urgent: false,
		});
	});

	it('counts to when answering closes once the options open, urgent in its last seconds', () => {
		expect(timerOf(draw(snapshotOf('question'), { now: OPENS_AT }))).toEqual({
			seconds: 20,
			urgent: false,
		});
		expect(timerOf(draw(snapshotOf('question'), { now: CLOSES_AT - 3_000 }))).toEqual({
			seconds: 3,
			urgent: true,
		});
	});

	it('counts the reveal and the podium to the phase’s deadline, never urgent', () => {
		for (const phase of ['reveal', 'game_over'] as const) {
			const now = 1_000_000;
			const html = draw(snapshotOf(phase, { deadline: now + 3_000 }), { now });
			expect(timerOf(html), phase).toEqual({ seconds: 3, urgent: false });
		}
	});

	it('shows no timer before the server’s clock is known', () => {
		expect(timerOf(draw(snapshotOf('question'), { now: null }))).toBeUndefined();
	});

	it('gives the host “End game”, and no one else', () => {
		for (const phase of QUIZ_PHASES) {
			expect(draw(snapshotOf(phase, { you: ANA })), phase).toContain(kit('kit.endGame'));
			expect(draw(snapshotOf(phase)), phase).not.toContain(kit('kit.endGame'));
		}
	});

	it('shows one who watches “Points” rather than a total', () => {
		// In the header, since the table's row says everyone's points to a screen reader.
		const header = /<header[\s\S]*?<\/header>/.exec(
			draw(snapshotOf('question', { you: ZOE })),
		)?.[0];
		expect(header).toContain(kit('kit.scores'));
		expect(header).not.toContain(t('points', { count: 0 }));
	});

	it('says a part it can’t draw doesn’t show in this version, in each language', () => {
		expect(draw(snapshotOf('auction'))).toContain(t('unknown'));
		expect(draw(snapshotOf('auction'), { texts: LANGUAGES.es })).toContain(es.unknown);
		const off = { ...VIEWS.question, opensAt: 'soon' };
		expect(draw(snapshotOf('question', { view: off }))).toContain(t('unknown'));
		expect(timerOf(draw(snapshotOf('auction')))).toBeUndefined();
	});

	it('shows each phase’s placeholder: the question’s text, or everyone ranked', () => {
		expect(draw(snapshotOf('question'))).toContain(VIEWS.question.question.text);
		expect(draw(snapshotOf('reveal'))).toContain(VIEWS.reveal.question.text);
		const over = draw(snapshotOf('game_over'));
		for (const name of ['Ana', 'Caro', 'Dani', kit('kit.you', { name: 'Beto' })]) {
			expect(over, name).toContain(name);
		}
	});
});
