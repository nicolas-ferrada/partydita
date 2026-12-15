// The game as a round of a match, drawn to HTML in English and Spanish, as the production client
// draws it in the Zapping: the header shows neither the round's number nor the player's points,
// which the match's banner over it holds, and everything else as on its own, the round's letter and
// the host's end of the game included; no start line, since the round's snapshot says it didn't
// start on its own. On its own, the header shows both, as it always did.
// One who watches reads only that they do in a round, since the table says when they play, at
// the match's next round, and on its own the game's own line, which says when.
import type { GameSnapshot, GameTranslate } from '@partydita/game-kit';
import {
	readTuttiFruttiGame,
	TUTTI_FRUTTI_PHASES,
	type TuttiFruttiGame,
	type TuttiFruttiPhase,
} from '@partydita/protocol';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import {
	ANA,
	contextOf,
	INPUT_OPENS_AT,
	kit,
	snapshotOf,
	translatorOf,
	VIEWS,
	ZOE,
} from './fixtures';
import Game from './Game.svelte';
import { headerOf } from './header';
import { en } from './texts/en';
import { es } from './texts/es';

/** The server's time on the fixtures' clock. */
const NOW = INPUT_OPENS_AT + 20_000;

const LANGUAGES = { en: translatorOf(en), es: translatorOf(es) } as const;

/** The screen's HTML in `t`'s language, without the markers Svelte leaves for hydration. */
const draw = (room: GameSnapshot, t: GameTranslate<typeof en>): string =>
	render(Game, { props: { context: contextOf(room, t) } }).body.replace(/<!--.*?-->/g, '');

const escaped = (text: string): string => text.replace(/&/g, '&amp;');

/** The player's points in the header, which open everyone's. */
const CHIP = `title="${kit('kit.scores')}"`;

/** The phases of a round once it has its letter, which its view counts as the game's second of 3. */
const PHASES = ['writing', 'closing', 'review', 'round_result'] as const;

/** The round's letter in its box. */
const LETTER = /class="box[^"]*" role="img" aria-label="[^"]*">M</;

/** Beto's screen in `phase`, which closes 15 s from now, unless told otherwise. */
const at = (phase: TuttiFruttiPhase, extra: Parameters<typeof snapshotOf>[1] = {}): GameSnapshot =>
	snapshotOf(phase, { deadline: NOW + 15_000, ...extra });

/** `room` as the app hands it to a round of a match: a round, never started on its own. */
const round = (room: GameSnapshot): GameSnapshot => ({ ...room, asRound: true, started: false });

const gameOf = (phase: TuttiFruttiPhase): TuttiFruttiGame => {
	const game = readTuttiFruttiGame({ phase, view: VIEWS[phase] });
	if (game === null) throw new Error(phase);
	return game;
};

describe('the header as a round of a match', () => {
	it('has no round in any phase, and everything else as on its own', () => {
		for (const phase of TUTTI_FRUTTI_PHASES) {
			const alone = headerOf(gameOf(phase), NOW + 15_000);
			expect(headerOf(gameOf(phase), NOW + 15_000, true), phase).toEqual({ ...alone, round: null });
		}
	});

	it('is the same on its own as before', () => {
		for (const phase of TUTTI_FRUTTI_PHASES) {
			const before = headerOf(gameOf(phase), NOW + 15_000);
			expect(headerOf(gameOf(phase), NOW + 15_000, false), phase).toEqual(before);
		}
		expect(headerOf(gameOf('writing'), NOW + 15_000).round).toEqual({ round: 2, total: 3 });
	});
});

describe('Game as a round of a match', () => {
	it('shows neither the round’s number nor the player’s points, in each language', () => {
		for (const [language, t] of Object.entries(LANGUAGES)) {
			for (const phase of PHASES) {
				const html = draw(round(at(phase)), t);
				const said = `${language} ${phase}`;
				expect(html, said).not.toContain(t('round', { round: 2, total: 3 }));
				expect(html, said).not.toContain(CHIP);
			}
		}
	});

	it('keeps the title, the letter, the timer, the rules and the host’s end of the game', () => {
		for (const [language, t] of Object.entries(LANGUAGES)) {
			for (const phase of PHASES) {
				const html = draw(round(at(phase, { you: ANA })), t);
				const said = `${language} ${phase}`;
				expect(html, said).toContain(`>${escaped(t(`phase.${phase}`))}</h2>`);
				expect(html, said).toMatch(LETTER);
				// As someone calls STOP!, no timer shows, as on its own.
				if (phase !== 'closing') expect(html, said).toContain('role="timer"');
				expect(html, said).toContain(`aria-label="${kit('kit.rules')}"`);
				expect(html, said).toContain(kit('kit.endGame'));
			}
		}
	});

	it('shows no start line', () => {
		for (const [language, t] of Object.entries(LANGUAGES)) {
			const html = draw(round(at('category_draw')), t);
			expect(html, language).not.toContain(escaped(t('startLine')));
		}
	});
});

describe('Game on its own', () => {
	it('shows the round’s number and the player’s points, as it always did, in each language', () => {
		for (const [language, t] of Object.entries(LANGUAGES)) {
			for (const phase of PHASES) {
				for (const room of [at(phase), { ...at(phase), asRound: false }]) {
					const html = draw(room, t);
					const said = `${language} ${phase}`;
					expect(html, said).toContain(t('round', { round: 2, total: 3 }));
					expect(html, said).toContain(CHIP);
				}
			}
		}
	});
});

describe('one who watches', () => {
	const WATCHED = ['category_write', 'writing'] as const;
	/** Zoe's screen, who came in mid-game, in `phase`. */
	const watched = (phase: (typeof WATCHED)[number]): GameSnapshot => at(phase, { you: ZOE });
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
