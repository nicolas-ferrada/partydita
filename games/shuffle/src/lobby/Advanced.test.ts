// The Zapping's advanced options drawn to HTML from the options the room holds, as the production
// client's form: the rounds it offers, the games that can come up as chips by the names the app
// gives, the last two on dimmed, and whether the last round counts double, each showing what the
// room holds.
import type { RoundGame } from '@partydita/game-kit';
import { SHUFFLE_WHEEL, type ShuffleOptions } from '@partydita/protocol';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import { gamesOf, translatorOf } from '../fixtures';
import { en } from '../texts/en';
import { es } from '../texts/es';
import Advanced from './Advanced.svelte';
import { FEWEST_GAMES } from './options';

/** The Zapping's options as the room holds them at the normal pace, defaults filled in. */
const HELD: ShuffleOptions = { stages: 5, games: [], doubleLast: true };

const LANGUAGES = { en, es } as const;

/** The options' HTML, without the markers Svelte leaves for hydration. */
const draw = (
	options: Partial<ShuffleOptions> = {},
	{
		language = 'en',
		chips = gamesOf(language).rounds,
	}: { language?: keyof typeof LANGUAGES; chips?: readonly RoundGame[] } = {},
): string =>
	render(Advanced, {
		props: {
			t: translatorOf(LANGUAGES[language]),
			options: { ...HELD, ...options },
			chips,
			onchange() {},
			ongame() {},
		},
	}).body.replace(/<!--.*?-->/g, '');

/** Each game's chip as it reads: its name, whether it's on, and whether it's off for presses. */
function chipsOf(html: string) {
	return [...html.matchAll(/<button([^>]*class="chip[^"]*"[^>]*)>([\s\S]*?)<\/button>/g)].map(
		([, attributes = '', inside = '']) => ({
			name: /<span class="name[^"]*">([^<]*)<\/span>/.exec(inside)?.[1] ?? '',
			on: attributes.includes('aria-pressed="true"'),
			dimmed: attributes.includes('disabled'),
		}),
	);
}

/** The choices of a row of segments, by its label, each as it reads, with the pressed one marked. */
function segmentsOf(html: string, label: string): string[] {
	const row = new RegExp(`aria-label="${label}">([\\s\\S]*?)</div>`).exec(html)?.[1] ?? '';
	return [...row.matchAll(/aria-pressed="(true|false)"[^>]*>([^<]*)</g)].map(
		([, pressed, name = '']) => `${name.trim()}${pressed === 'true' ? ' *' : ''}`,
	);
}

/** Whether the switch is on, by its title. */
const switchOn = (html: string): boolean => /role="switch" aria-checked="true"/.test(html);

describe('the Zapping’s advanced options', () => {
	it('offer the rounds the production client offers, the room’s pressed', () => {
		expect(segmentsOf(draw(), en['option.stages'])).toEqual(['2', '5 *', '8', '10', '12']);
		// A number it doesn't offer presses none.
		expect(segmentsOf(draw({ stages: 7 }), en['option.stages'])).toEqual([
			'2',
			'5',
			'8',
			'10',
			'12',
		]);
	});

	it('show a chip for each game of the wheel, by its name, every one on where the room holds none', () => {
		for (const language of ['en', 'es'] as const) {
			const games = gamesOf(language);
			const chips = chipsOf(draw({}, { language }));
			expect(
				chips.map(({ name }) => name),
				language,
			).toEqual(SHUFFLE_WHEEL.map((id) => games.name(id)));
			expect(
				chips.every(({ on, dimmed }) => on && !dimmed),
				language,
			).toBe(true);
		}
	});

	it('say how many games a list takes at least, in each language', () => {
		for (const language of ['en', 'es'] as const) {
			const t = translatorOf(LANGUAGES[language]);
			expect(draw({}, { language }), language).toContain(t('option.games', { min: FEWEST_GAMES }));
		}
	});

	it('show the room’s games on, and the rest off', () => {
		const chips = chipsOf(draw({ games: ['rate', 'quiz', 'dilemma'] }));
		const names = gamesOf('en');
		expect(chips.filter(({ on }) => on).map(({ name }) => name)).toEqual(
			['rate', 'dilemma', 'quiz'].map((id) => names.name(id)),
		);
		expect(chips.some(({ dimmed }) => dimmed)).toBe(false);
	});

	it('dim the last two on, which can’t be turned off, and nothing else', () => {
		const chips = chipsOf(draw({ games: ['rate', 'quiz'] }));
		const names = gamesOf('en');
		expect(chips.filter(({ dimmed }) => dimmed).map(({ name }) => name)).toEqual(
			['rate', 'quiz'].map((id) => names.name(id)),
		);
		expect(chips.filter(({ dimmed }) => dimmed).every(({ on }) => on)).toBe(true);
	});

	it('offer only the games of the wheel the app has, and none where it has fewer than two', () => {
		const some = gamesOf('en', ['impostor', 'rate', 'quiz']).rounds;
		expect(chipsOf(draw({}, { chips: some })).map(({ name }) => name)).toEqual(
			some.map((game) => game.name()),
		);
		const one = gamesOf('en', ['quiz']).rounds;
		const html = draw({}, { chips: one });
		expect(chipsOf(html)).toEqual([]);
		expect(html).not.toContain(en['option.games'].slice(0, 12));
	});

	it('turn the double last round on or off as the room holds it', () => {
		expect(draw()).toContain(en['option.doubleLast']);
		expect(switchOn(draw())).toBe(true);
		expect(switchOn(draw({ doubleLast: false }))).toBe(false);
		expect(draw({}, { language: 'es' })).toContain(es['option.doubleLast']);
	});
});
