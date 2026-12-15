// The game as a round of a match, drawn to HTML in English and Spanish, as the production client
// draws it in the Zapping: the header shows neither the word's number nor the player's points,
// which the match's banner over it holds, and everything else as on its own, whose turn it is, the
// category and the host's end of the game included; no start line, since the round's snapshot says
// it didn't start on its own. On its own, the header shows both, as it always did.
// One who watches reads only that they do in a round, since the table says when they play, at
// the match's next round, and on its own the game's own line, which says when.
import type { GameSnapshot, GameTranslate } from '@partydita/game-kit';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import { ANA, contextOf, kit, snapshotOf, translatorOf, VIEWS, ZOE } from './fixtures';
import Game from './Game.svelte';
import { en } from './texts/en';
import { es } from './texts/es';

const LANGUAGES = { en: translatorOf(en), es: translatorOf(es) } as const;

/** The screen's HTML in `t`'s language, without the markers Svelte leaves for hydration. */
const draw = (room: GameSnapshot, t: GameTranslate<typeof en>): string =>
	render(Game, { props: { context: contextOf(room, t) } }).body.replace(/<!--.*?-->/g, '');

/** The player's points in the header, which open everyone's. */
const CHIP = `title="${kit('kit.scores')}"`;

/** The phases a round plays: every one but the game's end, which the match skips. */
const PHASES = ['turn', 'word_result'] as const;

/** The word's number in each phase's view, of how many. */
const wordOf = (phase: (typeof PHASES)[number]) => ({
	round: VIEWS[phase].round,
	total: VIEWS[phase].totalRounds,
});

/** `room` as the app hands it to a round of a match: a round, never started on its own. */
const round = (room: GameSnapshot): GameSnapshot => ({ ...room, asRound: true, started: false });

describe('Game as a round of a match', () => {
	it('shows neither the word’s number nor the player’s points, in each language', () => {
		for (const [language, t] of Object.entries(LANGUAGES)) {
			for (const phase of PHASES) {
				const html = draw(round(snapshotOf(phase)), t);
				const said = `${language} ${phase}`;
				expect(html, said).not.toContain(t('wordOf', wordOf(phase)));
				expect(html, said).not.toContain(CHIP);
			}
		}
	});

	it('keeps the title, the category, the timer, the rules and the host’s end of the game', () => {
		for (const [language, t] of Object.entries(LANGUAGES)) {
			for (const phase of PHASES) {
				const html = draw(round(snapshotOf(phase, { you: ANA })), t);
				const said = `${language} ${phase}`;
				expect(html, said).toMatch(/<h2 class="title[^"]*">\s*\S/);
				expect(html, said).toContain(`>${VIEWS[phase].category.name}</span>`);
				expect(html, said).toContain('role="timer"');
				expect(html, said).toContain(`aria-label="${kit('kit.rules')}"`);
				expect(html, said).toContain(kit('kit.endGame'));
			}
		}
	});

	it('shows no start line', () => {
		for (const [language, t] of Object.entries(LANGUAGES)) {
			expect(draw(round(snapshotOf('turn')), t), language).not.toContain(t('startLine'));
		}
	});
});

describe('Game on its own', () => {
	it('shows the word’s number and the player’s points, as it always did, in each language', () => {
		for (const [language, t] of Object.entries(LANGUAGES)) {
			for (const phase of PHASES) {
				for (const room of [snapshotOf(phase), { ...snapshotOf(phase), asRound: false }]) {
					const html = draw(room, t);
					const said = `${language} ${phase}`;
					expect(html, said).toContain(`>${t('wordOf', wordOf(phase))}</span>`);
					expect(html, said).toContain(CHIP);
				}
			}
		}
	});
});

describe('one who watches', () => {
	const WATCHED = ['turn'] as const;
	/** Zoe's screen, who came in mid-game, in `phase`. */
	const watched = (phase: (typeof WATCHED)[number]): GameSnapshot =>
		snapshotOf(phase, { you: ZOE });
	/** The line in the controls' place that says only that they watch, in the table's words. */
	const ONLY = `>${kit('table.watching')}<`;

	it('reads only that they watch as a round of a match, never from which word they play', () => {
		for (const [language, t] of Object.entries(LANGUAGES)) {
			for (const phase of WATCHED) {
				const html = draw(round(watched(phase)), t);
				const said = `${language} ${phase}`;
				expect(html, said).toContain(ONLY);
				expect(html, said).not.toContain(t('watching'));
			}
		}
	});

	it('reads the game’s own line on its own, which says when they play', () => {
		for (const [language, t] of Object.entries(LANGUAGES)) {
			for (const phase of WATCHED) {
				for (const room of [watched(phase), { ...watched(phase), asRound: false }]) {
					const html = draw(room, t);
					const said = `${language} ${phase}`;
					expect(html, said).toContain(t('watching'));
					expect(html, said).not.toContain(ONLY);
				}
			}
		}
	});
});
