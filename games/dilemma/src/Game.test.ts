// The game's screen drawn to HTML, in every phase, in English and Spanish, as one who plays, the
// host and one who watches, as the production client frames it: the question, with the dilemma's
// number at its end and its category's line, or the game's end, the points as the game words them,
// the timer and the rules.
import type { GameSnapshot, GameTranslate } from '@partydita/game-kit';
import { DILEMMA_PHASES, type DilemmaPhase } from '@partydita/protocol';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import {
	ANA,
	BETO,
	CLOSES_AT,
	contextOf,
	kit,
	snapshotOf,
	translatorOf,
	VIEWS,
	ZOE,
} from './fixtures';
import Game from './Game.svelte';
import { categoryIconOf, NEUTRAL_ICON } from './icons';
import { en } from './texts/en';
import { es } from './texts/es';

const LANGUAGES = { en: translatorOf(en), es: translatorOf(es) } as const;
const t = LANGUAGES.en;

/** The screen's HTML, without the markers Svelte leaves for hydration. */
const draw = (room: GameSnapshot, texts: GameTranslate<typeof en> = t): string =>
	render(Game, { props: { context: contextOf(room, texts) } }).body.replace(/<!--.*?-->/g, '');

/** The header's title as it reads. */
const titleOf = (html: string): string =>
	(/<h2 class="title[^"]*">([\s\S]*?)<\/h2>/.exec(html)?.[1] ?? '').trim();

/** The category's line under the title's row: its icon's path and its words. */
function categoryOf(html: string): { icon: string; label: string } | null {
	const line = /<p class="category[^"]*">([\s\S]*?)<\/p>/.exec(html)?.[1];
	if (line === undefined) return null;
	return {
		icon: /<path d="([^"]*)"/.exec(line)?.[1] ?? '',
		label: /<span class="name[^"]*">([^<]*)<\/span>/.exec(line)?.[1] ?? '',
	};
}

/** The timer's seconds as it shows them, and whether they're urgent. */
function timerOf(html: string): { seconds: string; urgent: boolean } | null {
	const timer = /<span class="([^"]*)" role="timer"[^>]*aria-label="kit\.secondsLeft (\d+)"/.exec(
		html,
	);
	if (timer === null) return null;
	return { seconds: timer[2] ?? '', urgent: /\burgent\b/.test(timer[1] ?? '') };
}

/** Each phase's title as the header says it. */
const TITLES = {
	en: { choose: en.question, reveal: en.question, game_over: en['phase.game_over'] },
	es: { choose: es.question, reveal: es.question, game_over: es['phase.game_over'] },
} as const satisfies Record<keyof typeof LANGUAGES, Record<DilemmaPhase, string>>;

/** The dilemma's number in the fixtures' views: the fourth of 10. */
const COUNT = { n: 4, total: 10 };

describe('Game', () => {
	it('frames every phase under its title, the points and the rules, in each language', () => {
		for (const [language, texts] of Object.entries(LANGUAGES) as [
			keyof typeof LANGUAGES,
			GameTranslate<typeof en>,
		][]) {
			for (const phase of DILEMMA_PHASES) {
				const html = draw(snapshotOf(phase), texts);
				const at = `${language} ${phase}`;
				expect(titleOf(html), at).toBe(TITLES[language][phase]);
				// The dilemma's number on a chip at the title's end, while it's picked and revealed.
				const chip = `>${texts('dilemmaOf', COUNT)}</span>`;
				if (phase === 'game_over') expect(html, at).not.toContain(chip);
				else expect(html, at).toContain(chip);
				expect(html, at).toContain(texts('points', { count: VIEWS[phase].scores[BETO] }));
				expect(html, at).toContain(`aria-label="${kit('kit.rules')}"`);
			}
		}
	});

	it('words the points as the production client does', () => {
		expect(draw(snapshotOf('choose'))).toContain('>3 pts<');
		expect(draw(snapshotOf('choose'), LANGUAGES.es)).toContain('>3 pts<');
	});

	it('shows the category with its icon on its own line under the title as it’s picked and revealed', () => {
		for (const phase of ['choose', 'reveal'] as const) {
			expect(categoryOf(draw(snapshotOf(phase))), phase).toEqual({
				icon: categoryIconOf('food').d,
				label: 'Food',
			});
		}
		expect(categoryOf(draw(snapshotOf('game_over')))).toBeNull();
	});

	it('draws a category it doesn’t know with the neutral icon, and its name', () => {
		const dilemma = { ...VIEWS.choose.dilemma, cat: 'a_newer_category', catName: 'Space' };
		const html = draw(snapshotOf('choose', { view: { ...VIEWS.choose, dilemma } }));
		expect(categoryOf(html)).toEqual({ icon: NEUTRAL_ICON.d, label: 'Space' });
	});

	it('counts the pick down to when it closes, urgent in its last seconds', () => {
		expect(timerOf(draw(snapshotOf('choose')))).toEqual({
			seconds: String(CLOSES_AT / 1000),
			urgent: false,
		});
		const closing = { ...VIEWS.choose, closesAt: 3_000 };
		expect(timerOf(draw(snapshotOf('choose', { view: closing })))).toEqual({
			seconds: '3',
			urgent: true,
		});
	});

	it('counts the reveal and the game’s end down to the phase’s deadline, never urgent', () => {
		for (const phase of ['reveal', 'game_over'] as const) {
			expect(timerOf(draw(snapshotOf(phase))), phase).toEqual({ seconds: '60', urgent: false });
			expect(timerOf(draw(snapshotOf(phase, { deadline: 3_000 }))), phase).toEqual({
				seconds: '3',
				urgent: false,
			});
		}
	});

	it('asks the production client’s question over the options, as they’re picked and revealed', () => {
		for (const phase of ['choose', 'reveal'] as const) {
			expect(draw(snapshotOf(phase)), phase).toContain(`>${en.question}</h2>`);
			expect(draw(snapshotOf(phase), LANGUAGES.es), phase).toContain(`>${es.question}</h2>`);
			for (const option of VIEWS[phase].dilemma.options) {
				expect(draw(snapshotOf(phase)), phase).toContain(`>${option}</span>`);
			}
		}
		expect(draw(snapshotOf('game_over'))).not.toContain(en.question);
	});

	it('tells one who watches, first, that they play from the next dilemma, with “Points” for a total', () => {
		for (const watcher of [
			snapshotOf('choose', { you: ZOE }),
			snapshotOf('choose', { own: { index: 3, role: 'spectator' } }),
		]) {
			const html = draw(watcher);
			expect(html).toContain(t('watching'));
			expect(html.indexOf(t('watching'))).toBeLessThan(html.indexOf('Pizza forever'));
			expect(html).toContain(kit('kit.scores'));
		}
		expect(draw(snapshotOf('choose'))).not.toContain(t('watching'));
		expect(draw(snapshotOf('reveal', { you: ZOE }))).not.toContain(t('watching'));
	});

	it('gives the host “End game”, and no one else', () => {
		for (const phase of DILEMMA_PHASES) {
			expect(draw(snapshotOf(phase, { you: ANA })), phase).toContain(kit('kit.endGame'));
			expect(draw(snapshotOf(phase)), phase).not.toContain(kit('kit.endGame'));
		}
	});

	it('says a part it can’t draw doesn’t show in this version', () => {
		expect(draw(snapshotOf('auction'))).toContain(t('unknown'));
		const off = { ...VIEWS.reveal, result: null };
		expect(draw(snapshotOf('reveal', { view: off }))).toContain(t('unknown'));
		expect(draw(snapshotOf('choose'))).not.toContain(t('unknown'));
	});
});
