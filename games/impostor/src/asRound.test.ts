// The game as a round of a match, drawn to HTML in English and Spanish, as the production client
// draws it in the Zapping: the header shows neither the round's number nor the player's points,
// which the match's banner over it holds, and everything else as on its own, the host's end of the
// game included; no start line, since the round's snapshot says it didn't start on its own. On its
// own, the header shows both, as it always did.
// One who watches reads only that they do in a round, since the table says when they play, at
// the match's next round, and on its own the game's own line, which says when.
import type { GameSnapshot, GameTranslate } from '@partydita/game-kit';
import { GAME_OVER_PHASE, IMPOSTOR_PHASES, type ImpostorPhase } from '@partydita/protocol';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import {
	ANA,
	BETO,
	contextOf,
	kit,
	PRIVATE,
	SEATED_PHASES,
	snapshotOf,
	translatorOf,
	ZOE,
} from './fixtures';
import Game from './Game.svelte';
import { en } from './texts/en';
import { es } from './texts/es';

const LANGUAGES = { en: translatorOf(en), es: translatorOf(es) } as const;

/** The screen's HTML in `t`'s language, without the markers Svelte leaves for hydration. */
const draw = (room: GameSnapshot, t: GameTranslate<typeof en>): string =>
	render(Game, { props: { context: contextOf(room, t) } }).body.replace(/<!--.*?-->/g, '');

const escaped = (text: string): string => text.replace(/&/g, '&amp;');

/** A button whose words are `text`, alone. */
const button = (text: string): RegExp => new RegExp(`<button[^>]*>\\s*${text}\\s*</button>`);

/** The player's points in the header, which open everyone's. */
const CHIP = `title="${kit('kit.scores')}"`;

/** The phases a round plays: every one but the game's end, which the match skips. */
const PHASES = IMPOSTOR_PHASES.filter((phase) => phase !== GAME_OVER_PHASE);

/** Beto's screen in `phase`, as a civilian where the phase deals cards, unless told otherwise. */
const at = (phase: ImpostorPhase, extra: Parameters<typeof snapshotOf>[1] = {}): GameSnapshot =>
	snapshotOf(phase, { own: SEATED_PHASES.includes(phase) ? PRIVATE.civilian() : null, ...extra });

/** `room` as the app hands it to a round of a match: a round, never started on its own. */
const round = (room: GameSnapshot): GameSnapshot => ({ ...room, asRound: true, started: false });

describe('Game as a round of a match', () => {
	it('shows neither the round’s number nor the player’s points, in each language', () => {
		for (const [language, t] of Object.entries(LANGUAGES)) {
			for (const phase of PHASES) {
				const html = draw(round(at(phase)), t);
				expect(html, `${language} ${phase}`).not.toContain(t('round', { round: 2, total: 3 }));
				expect(html, `${language} ${phase}`).not.toContain(CHIP);
			}
		}
	});

	it('keeps the title, the category, the timer, the rules and the host’s end of the game', () => {
		for (const [language, t] of Object.entries(LANGUAGES)) {
			for (const phase of PHASES) {
				const html = draw(round(at(phase, { you: ANA })), t);
				const said = `${language} ${phase}`;
				expect(html, said).toContain(`>${escaped(t(`phase.${phase}`))}</h2>`);
				expect(html, said).toContain('Fruits &amp; vegetables');
				expect(html, said).toContain('role="timer"');
				expect(html, said).toContain(`aria-label="${kit('kit.rules')}"`);
				expect(html, said).toContain(kit('kit.endGame'));
			}
		}
	});

	it('shows no start line', () => {
		for (const [language, t] of Object.entries(LANGUAGES)) {
			expect(draw(round(at('role_reveal')), t), language).not.toContain(escaped(t('startLine')));
		}
	});

	it('moves the host on to the results at the round’s result, never to a next round', () => {
		for (const [language, t] of Object.entries(LANGUAGES)) {
			const html = draw(round(at('round_result', { host: BETO })), t);
			expect(html, language).toMatch(button(t('round.results')));
			expect(html, language).not.toContain(t('round.next'));
		}
	});
});

describe('Game on its own', () => {
	it('shows the round’s number and the player’s points, as it always did, in each language', () => {
		for (const [language, t] of Object.entries(LANGUAGES)) {
			for (const phase of PHASES) {
				for (const room of [at(phase), { ...at(phase), asRound: false }]) {
					const html = draw(room, t);
					expect(html, `${language} ${phase}`).toContain(t('round', { round: 2, total: 3 }));
					expect(html, `${language} ${phase}`).toContain(CHIP);
				}
			}
		}
	});

	it('moves the host on to the next round at the round’s result, as it always did', () => {
		for (const [language, t] of Object.entries(LANGUAGES)) {
			const html = draw(at('round_result', { host: BETO }), t);
			expect(html, language).toMatch(button(t('round.next')));
			expect(html, language).not.toMatch(button(t('round.results')));
		}
	});
});

describe('one who watches', () => {
	const WATCHED = ['role_reveal', 'clues', 'discussion', 'vote'] as const;
	/** Zoe's screen, who came in mid-game, in `phase`. */
	const watched = (phase: (typeof WATCHED)[number]): GameSnapshot =>
		at(phase, { you: ZOE, watching: true, own: null });
	/** The line in the controls' place that says only that they watch, in the table's words. */
	const ONLY = `>${kit('table.watching')}<`;

	it('reads only that they watch as a round of a match, never from which round they play', () => {
		for (const [language, t] of Object.entries(LANGUAGES)) {
			for (const phase of WATCHED) {
				const html = draw(round(watched(phase)), t);
				const said = `${language} ${phase}`;
				expect(html, said).toContain(ONLY);
				expect(html, said).not.toContain(escaped(t('watching')));
			}
		}
	});

	it('reads the game’s own line on its own, which says when they play', () => {
		for (const [language, t] of Object.entries(LANGUAGES)) {
			for (const phase of WATCHED) {
				for (const room of [watched(phase), { ...watched(phase), asRound: false }]) {
					const html = draw(room, t);
					const said = `${language} ${phase}`;
					expect(html, said).toContain(escaped(t('watching')));
					expect(html, said).not.toContain(ONLY);
				}
			}
		}
	});
});
