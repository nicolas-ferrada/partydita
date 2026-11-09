// The game's screen drawn to HTML, in every phase, in English and Spanish, as one who plays, the
// one whose turn it is, the host and one who watches, as the production client frames it: whose turn
// it is or the phase's title, the word's number, the points as the game words them, and during the
// turns, who plays when, as the view says.
import type { GameSnapshot, GameTranslate } from '@partydita/game-kit';
import { HIDDEN_WORD_PHASES, type HiddenWordPhase } from '@partydita/protocol';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import {
	ANA,
	BETO,
	CARO,
	contextOf,
	DANI,
	kit,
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

/** The screen's HTML, without the markers Svelte leaves for hydration. */
const draw = (room: GameSnapshot, texts: GameTranslate<typeof en> = t): string =>
	render(Game, { props: { context: contextOf(room, texts) } }).body.replace(/<!--.*?-->/g, '');

/** The header's title as it reads: what screen readers skip, its tags and the spaces between gone. */
function titleOf(html: string): string {
	let title = /<h2 class="title[^"]*">([\s\S]*?)<\/h2>/.exec(html)?.[1] ?? '';
	// Innermost first, until none is left, as an avatar holds its own hidden initial.
	for (let before = ''; before !== title;) {
		before = title;
		title = title.replace(/<span[^>]*aria-hidden="true"[^>]*>[^<]*<\/span>/g, '');
	}
	return title
		.replace(/<[^>]+>/g, ' ')
		.replace(/\s+/g, ' ')
		.trim();
}

/** The turn order's seats, each as it reads: its name, and whether it's the turn's or next. */
function seatsOf(html: string): string[] {
	const order = /<ol class="seats[^"]*"[^>]*>([\s\S]*?)<\/ol>/.exec(html)?.[1];
	return [...(order ?? '').matchAll(/<li([^>]*)>([\s\S]*?)<\/li>/g)].map(([, attributes, seat]) => {
		const name = /<span class="name[^"]*">\s*([^<]*?)\s*<\/span>/.exec(seat ?? '')?.[1] ?? '';
		const marks = [
			attributes?.includes('aria-current') ? 'turn' : '',
			/class="next shown/.test(seat ?? '') ? 'next' : '',
		].filter(Boolean);
		return [name, ...marks].join(' ');
	});
}

/** Each phase's title as the header says it to Beto, who plays and doesn't host. */
const TITLES = {
	en: { turn: 'Dani’s turn', word_result: 'The word', game_over: 'Game over' },
	es: { turn: 'Turno de Dani', word_result: 'La palabra', game_over: 'Fin del juego' },
} as const satisfies Record<keyof typeof LANGUAGES, Record<HiddenWordPhase, string>>;

describe('Game', () => {
	it('frames every phase under its title, the word’s number and the points, in each language', () => {
		for (const [language, texts] of Object.entries(LANGUAGES) as [
			keyof typeof LANGUAGES,
			GameTranslate<typeof en>,
		][]) {
			for (const phase of HIDDEN_WORD_PHASES) {
				const html = draw(snapshotOf(phase), texts);
				const view = VIEWS[phase];
				const at = `${language} ${phase}`;
				expect(titleOf(html), at).toBe(TITLES[language][phase]);
				expect(html, at).toContain(
					`>${texts('wordOf', { round: view.round, total: view.totalRounds })}</span>`,
				);
				expect(html, at).toContain(texts('points', { count: view.scores[BETO] }));
				expect(html, at).toContain(`aria-label="${kit('kit.rules')}"`);
			}
		}
	});

	it('puts the portrait of whoever plays before whose turn it is', () => {
		const html = draw(snapshotOf('turn'));
		const title = /<h2 class="title[^"]*">([\s\S]*?)<\/h2>/.exec(html)?.[1] ?? '';
		expect(title).toMatch(/class="face[^"]*"[^>]*style="width: 26px; height: 26px;"/);
		expect(title.indexOf('class="face')).toBeLessThan(title.indexOf(TITLES.en.turn));
	});

	it('says "Your turn!" in its yellow chip on the player’s own turn, in each language', () => {
		const mine = snapshotOf('turn', { you: DANI });
		expect(titleOf(draw(mine))).toBe(en['phase.yourTurn']);
		expect(draw(mine)).toContain(`<span class="chip`);
		expect(titleOf(draw(mine, LANGUAGES.es))).toBe(es['phase.yourTurn']);
		expect(draw(snapshotOf('turn'))).not.toContain(`<span class="chip`);
	});

	it('says whose turn it is, never "Your turn!", to one who watches', () => {
		const html = draw(snapshotOf('turn', { you: DANI, watching: true }));
		expect(titleOf(html)).toBe(t('phase.turnOf', { name: 'Dani' }));
	});

	it('shows who plays when during the turns, the player named “you”', () => {
		expect(seatsOf(draw(snapshotOf('turn')))).toEqual(['Caro', 'Dani turn', 'Ana next', en.you]);
		expect(seatsOf(draw(snapshotOf('turn'), LANGUAGES.es))).toContain(es.you);
	});

	it('marks who comes next as the view says, never as the order would have it', () => {
		const view = { ...VIEWS.turn, next: BETO };
		expect(seatsOf(draw(snapshotOf('turn', { view })))).toEqual([
			'Caro',
			'Dani turn',
			'Ana',
			`${en.you} next`,
		]);
		const none = { ...VIEWS.turn, next: null };
		expect(seatsOf(draw(snapshotOf('turn', { view: none })))).toEqual([
			'Caro',
			'Dani turn',
			'Ana',
			en.you,
		]);
	});

	it('leaves who left the table out of the turn order', () => {
		const view = { ...VIEWS.turn, players: [ANA, BETO, DANI] };
		expect(seatsOf(draw(snapshotOf('turn', { view })))).not.toContain('Caro');
		expect(seatsOf(draw(snapshotOf('turn', { view }))).length).toBe(3);
	});

	it('shows no turn order outside the turns', () => {
		for (const phase of ['word_result', 'game_over'] as const) {
			expect(seatsOf(draw(snapshotOf(phase))), phase).toEqual([]);
		}
	});

	it('shows the word’s category under the header, in the turns and the word’s result', () => {
		for (const phase of ['turn', 'word_result'] as const) {
			expect(draw(snapshotOf(phase)), phase).toContain(`>${VIEWS[phase].category.name}</span>`);
		}
	});

	it('gives the host “End game”, and no one else', () => {
		for (const phase of HIDDEN_WORD_PHASES) {
			expect(draw(snapshotOf(phase, { you: ANA })), phase).toContain(kit('kit.endGame'));
			expect(draw(snapshotOf(phase)), phase).not.toContain(kit('kit.endGame'));
		}
	});

	it('shows one who watches “Points” rather than a total', () => {
		const html = draw(snapshotOf('turn', { you: ZOE }));
		expect(html).toContain(kit('kit.scores'));
		expect(html).not.toContain(t('points', { count: 0 }));
	});

	it('says a part it can’t draw doesn’t show in this version, its earlier rules too', () => {
		expect(draw(snapshotOf('auction'))).toContain(t('unknown'));
		const earlier = { ...VIEWS.turn, rules: 'v2' };
		expect(draw(snapshotOf('turn', { view: earlier }))).toContain(t('unknown'));
		expect(draw(snapshotOf('turn'))).not.toContain(t('unknown'));
	});

	it('names who left and the audience’s seat whose turn it is', () => {
		const gone = { ...VIEWS.turn, turnOf: 'p-gone', order: [CARO, 'p-gone'] };
		expect(titleOf(draw(snapshotOf('turn', { view: gone })))).toBe(
			t('phase.turnOf', { name: kit('scoreboard.gone') }),
		);
	});
});
