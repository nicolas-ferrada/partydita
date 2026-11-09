// The game's frame drawn to HTML in every phase, in English and Spanish, as the production client
// lays it out: the phase's title, the round, the player's points in "pts", the timer, the rules and
// the host's end of the game, over the phase's body; the line for one who watches, and what a phase
// this version can't draw says.
import type { GameSnapshot } from '@partydita/game-kit';
import { RATE_PHASES, type RatePhase } from '@partydita/protocol';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import {
	ANA,
	contextOf,
	kit,
	NOW,
	PRIVATE,
	SCORES,
	snapshotOf,
	translatorOf,
	VIEWS,
	WRITE_ENDS_AT,
	ZOE,
} from './fixtures';
import Game from './Game.svelte';
import { en } from './texts/en';
import { es } from './texts/es';

const LANGUAGES = { en: translatorOf(en), es: translatorOf(es) };

/** The screen's HTML in `language`, without the markers Svelte leaves for hydration. */
const draw = (room: GameSnapshot, language: keyof typeof LANGUAGES = 'en'): string =>
	render(Game, { props: { context: contextOf(room, LANGUAGES[language]) } }).body.replace(
		/<!--.*?-->/g,
		'',
	);

/** Beto's screen in `phase`, with his own view of it, which closes 15 s from now. */
const at = (phase: RatePhase, extra: Parameters<typeof snapshotOf>[1] = {}): GameSnapshot =>
	snapshotOf(phase, { own: OWN[phase], ...extra });

/** Beto's own view in each phase. */
const OWN: { readonly [Phase in RatePhase]: unknown } = {
	writing: PRIVATE.writing(),
	rating: PRIVATE.rating(),
	reveal: PRIVATE.reveal(),
	round_result: PRIVATE.over(),
	game_over: PRIVATE.over(2),
};

const escaped = (text: string): string => text.replace(/&/g, '&amp;');

/** The timer's words for `seconds` left. */
const timer = (seconds: number): string => `aria-label="${kit('kit.secondsLeft', { seconds })}"`;

describe('Game', () => {
	it('titles every phase, with the round, in each language', () => {
		for (const [language, t] of Object.entries(LANGUAGES)) {
			for (const phase of RATE_PHASES) {
				const html = draw(at(phase), language as keyof typeof LANGUAGES);
				const said = `${language} ${phase}`;
				expect(html, said).toContain(`>${escaped(t(`phase.${phase}`))}</h2>`);
				const round = phase === 'game_over' ? 2 : 1;
				expect(html, said).toContain(t('round', { round, total: 2 }));
			}
		}
	});

	it('counts the writing down to when it runs out, and every other phase to its deadline', () => {
		expect(draw(at('writing'))).toContain(timer((WRITE_ENDS_AT - NOW) / 1000));
		for (const phase of RATE_PHASES.filter((each) => each !== 'writing')) {
			expect(draw(at(phase)), phase).toContain(timer(15));
		}
	});

	it('turns the writing’s timer urgent in its last 10 seconds, and every other phase’s in its last 5', () => {
		const urgent = /class="timer urgent[ "]/;
		const writing = (left: number) =>
			at('writing', { view: { ...VIEWS.writing, writeEndsAt: NOW + left * 1000 } });
		expect(draw(writing(9))).toMatch(urgent);
		expect(draw(writing(10))).not.toMatch(urgent);
		for (const phase of RATE_PHASES.filter((each) => each !== 'writing')) {
			expect(draw(at(phase, { deadline: NOW + 4_000 })), phase).toMatch(urgent);
			expect(draw(at(phase, { deadline: NOW + 9_000 })), phase).not.toMatch(urgent);
		}
	});

	it('shows the player’s points as the production client words them, in each language', () => {
		for (const [language, t] of Object.entries(LANGUAGES)) {
			for (const phase of RATE_PHASES) {
				const html = draw(at(phase), language as keyof typeof LANGUAGES);
				expect(html, `${language} ${phase}`).toContain(t('points', { count: SCORES[phase] }));
			}
		}
	});

	it('shows one who watches no points, and tells them they play from the next round', () => {
		for (const phase of ['writing', 'rating'] as const) {
			for (const [language, t] of Object.entries(LANGUAGES)) {
				const html = draw(at(phase, { you: ZOE, own: null }), language as keyof typeof LANGUAGES);
				expect(html, `${language} ${phase}`).toContain(escaped(t('watching')));
				expect(html, `${language} ${phase}`).toContain(kit('kit.scores'));
			}
			const spectator = draw(at(phase, { own: PRIVATE.spectator() }));
			expect(spectator, phase).toContain(escaped(LANGUAGES.en('watching')));
			expect(draw(at(phase)), phase).not.toContain(escaped(LANGUAGES.en('watching')));
		}
	});

	it('offers the rules to everyone, and the end of the game to the host alone', () => {
		for (const phase of RATE_PHASES) {
			const guest = draw(at(phase));
			expect(guest, phase).toContain(`aria-label="${kit('kit.rules')}"`);
			expect(guest, phase).not.toContain(kit('kit.endGame'));
			expect(draw(at(phase, { you: ANA })), phase).toContain(kit('kit.endGame'));
		}
	});

	it('says a phase this version can’t draw doesn’t show, under no title, in each language', () => {
		for (const [language, t] of Object.entries(LANGUAGES)) {
			for (const room of [
				snapshotOf('a_newer_phase'),
				snapshotOf('rating', { view: VIEWS.writing }),
			]) {
				const html = draw(room, language as keyof typeof LANGUAGES);
				expect(html, language).toContain(escaped(t('unknown')));
				expect(html, language).toContain('<h2 class="title');
				expect(html, language).not.toMatch(/<h2 class="title[^"]*">[^<]/);
				expect(html, language).not.toContain('role="timer"');
			}
		}
	});
});
