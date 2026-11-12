// The game's frame drawn to HTML in every phase, in English and Spanish, as the production client
// lays it out: the round's letter, the phase's title, the round, the player's points in "pts", the
// timer, the rules and the host's end of the game, over the phase's body; the line for one who
// watches, and what a phase this version can't draw says.
import type { GameSnapshot } from '@partydita/game-kit';
import { TUTTI_FRUTTI_PHASES, type TuttiFruttiPhase } from '@partydita/protocol';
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
	WRITE_ENDS_AT,
	ZOE,
} from './fixtures';
import Game from './Game.svelte';
import { en } from './texts/en';
import { es } from './texts/es';

/** The server's time on the fixtures' clock. */
const NOW = INPUT_OPENS_AT + 20_000;

const LANGUAGES = { en: translatorOf(en), es: translatorOf(es) };

/** The screen's HTML in `language`, without the markers Svelte leaves for hydration. */
const draw = (room: GameSnapshot, language: keyof typeof LANGUAGES = 'en'): string =>
	render(Game, { props: { context: contextOf(room, LANGUAGES[language]) } }).body.replace(
		/<!--.*?-->/g,
		'',
	);

/** Beto's screen in `phase`, which closes 15 s from now. */
const at = (phase: TuttiFruttiPhase, extra: Parameters<typeof snapshotOf>[1] = {}): GameSnapshot =>
	snapshotOf(phase, { deadline: NOW + 15_000, ...extra });

/** Each phase's round, as its view has it. */
const ROUNDS: { readonly [Phase in TuttiFruttiPhase]: number } = {
	category_write: 0,
	category_draw: 0,
	writing: 2,
	closing: 2,
	review: 2,
	round_result: 2,
	game_over: 3,
};

/** Beto's points in each phase. */
const SCORES: { readonly [Phase in TuttiFruttiPhase]: number } = {
	category_write: 0,
	category_draw: 0,
	writing: 30,
	closing: 30,
	review: 30,
	round_result: 55,
	game_over: 70,
};

const escaped = (text: string): string => text.replace(/&/g, '&amp;');

describe('Game', () => {
	it('titles every phase, with the round once the first one starts, in each language', () => {
		for (const [language, t] of Object.entries(LANGUAGES)) {
			for (const phase of TUTTI_FRUTTI_PHASES) {
				const html = draw(at(phase), language as keyof typeof LANGUAGES);
				const said = `${language} ${phase}`;
				expect(html, said).toMatch(new RegExp(`>${escaped(t(`phase.${phase}`))}</h2>`));
				const round = t('round', { round: ROUNDS[phase], total: 3 });
				if (ROUNDS[phase] > 0) expect(html, said).toContain(round);
				else expect(html, said).not.toContain(t('round', { round: 0, total: 3 }));
			}
		}
	});

	it('shows the round’s letter from the writing to the round’s result, as what it is', () => {
		const letter = /class="box[^"]*" role="img" aria-label="([^"]*)">([A-ZÑ])</;
		for (const phase of ['writing', 'closing', 'review', 'round_result'] as const) {
			const [, label, shown] = letter.exec(draw(at(phase))) ?? [];
			expect(shown, phase).toBe('M');
			expect(label, phase).toBe(`${LANGUAGES.en('writing.letterIs')} M`);
		}
		for (const phase of ['category_write', 'category_draw', 'game_over'] as const) {
			expect(draw(at(phase)), phase).not.toMatch(letter);
		}
	});

	it('counts the writing down to when it ends, and shows no timer once someone calls STOP!', () => {
		expect(draw(at('writing'))).toContain(
			`aria-label="${kit('kit.secondsLeft', { seconds: (WRITE_ENDS_AT - NOW) / 1000 })}"`,
		);
		expect(draw(at('closing'))).not.toContain('role="timer"');
		for (const phase of ['category_write', 'review', 'round_result', 'game_over'] as const) {
			expect(draw(at(phase)), phase).toContain(
				`aria-label="${kit('kit.secondsLeft', { seconds: 15 })}"`,
			);
		}
	});

	it('shows the player’s points as the production client words them, in each language', () => {
		for (const [language, t] of Object.entries(LANGUAGES)) {
			for (const phase of TUTTI_FRUTTI_PHASES) {
				const html = draw(at(phase), language as keyof typeof LANGUAGES);
				expect(html, `${language} ${phase}`).toContain(t('points', { count: SCORES[phase] }));
			}
		}
	});

	it('shows one who watches no points, and tells them they’ll play from the next round', () => {
		for (const phase of ['category_write', 'writing', 'closing'] as const) {
			const html = draw(at(phase, { you: ZOE }));
			expect(html, phase).toContain(escaped(LANGUAGES.en('watching')));
			expect(html, phase).toContain(kit('kit.scores'));
		}
		expect(draw(at('writing'))).not.toContain(escaped(LANGUAGES.en('watching')));
		expect(draw(at('writing', { you: ZOE }), 'es')).toContain(LANGUAGES.es('watching'));
	});

	it('offers the rules to everyone, and the end of the game to the host alone', () => {
		for (const phase of TUTTI_FRUTTI_PHASES) {
			const guest = draw(at(phase));
			expect(guest, phase).toContain(`aria-label="${kit('kit.rules')}"`);
			expect(guest, phase).not.toContain(kit('kit.endGame'));
			expect(draw(at(phase, { you: ANA })), phase).toContain(kit('kit.endGame'));
		}
	});

	it('says a phase this version can’t draw doesn’t show, under no title, in each language', () => {
		for (const [language, t] of Object.entries(LANGUAGES)) {
			for (const room of [
				at('writing', { view: { ...VIEWS.writing, rules: 'v2' } }),
				snapshotOf('a_newer_phase'),
			]) {
				const html = draw(room, language as keyof typeof LANGUAGES);
				expect(html, language).toContain(t('unknown'));
				expect(html, language).toContain('<h2 class="title');
				expect(html, language).not.toMatch(/<h2 class="title[^"]*">[^<]/);
			}
		}
	});
});
