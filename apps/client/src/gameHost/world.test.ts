// The world a game's lobby shows in at the table: which game's it is, from the room's view, and
// that the words the lobby writes on it read on every game's color, measured with WCAG 2.2's contrast
// on the veil as deep as it is under them.
import { PALETTE } from '@partydita/game-kit/palette';
import { COLOR, SHADE } from '@partydita/ui/theme';
import type { GameModule } from '@partydita/game-kit';
import type { GameState, SelectedGame } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { fakeCard } from './fakeCard';
import { GAMES, listedGames, type GameEntry, type ListedGame } from './registry';
import { worldGame } from './world';

/** A color's relative luminance, as WCAG 2.2 counts it. */
function luminance(hex: string): number {
	const [r, g, b] = [16, 8, 0].map((shift) => {
		const channel = ((Number.parseInt(hex.slice(1), 16) >> shift) & 255) / 255;
		return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
	}) as [number, number, number];
	return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG's contrast ratio between two colors, from 1 to 21. */
function contrast(one: string, other: string): number {
	const [light, dark] = [luminance(one), luminance(other)].sort((a, b) => b - a) as [
		number,
		number,
	];
	return (light + 0.05) / (dark + 0.05);
}

/** Black seen through at `alpha` over `under`, as the page blends the veil, written #RRGGBB. */
function veiled(under: string, alpha: number): string {
	return `#${[16, 8, 0]
		.map((shift) => (Number.parseInt(under.slice(1), 16) >> shift) & 255)
		.map((channel) => Math.round(channel * (1 - alpha)))
		.map((channel) => channel.toString(16).padStart(2, '0'))
		.join('')}`;
}

/** `over` seen through at `alpha` on `under`, as the page blends them, written #RRGGBB. */
function blend(over: string, alpha: number, under: string): string {
	const channels = (hex: string) =>
		[16, 8, 0].map((shift) => (Number.parseInt(hex.slice(1), 16) >> shift) & 255);
	const [top, bottom] = [channels(over), channels(under)];
	return `#${top
		.map((channel, i) => Math.round(channel * alpha + (bottom[i] ?? 0) * (1 - alpha)))
		.map((channel) => channel.toString(16).padStart(2, '0'))
		.join('')}`;
}

const module: Promise<GameModule> = new Promise(() => {});
const entry = (available = true, extra: Partial<GameEntry> = {}): GameEntry => ({
	name: { en: 'A game', es: 'Un juego', pt: '[pt] A game' },
	card: fakeCard(),
	load: () => module,
	available,
	...extra,
});
const QUIZ: ListedGame = { id: 'quiz', entry: entry() };
const RATE: ListedGame = { id: 'rate', entry: entry() };
const LOCKED: ListedGame = { id: 'dilemma', entry: entry(false) };
const PICKED: SelectedGame = { id: 'quiz', options: {} };
const RUNNING = { id: 'quiz' } as GameState;

describe('the game whose world the table shows', () => {
	it('is the room’s pick among the place’s games, while no game runs', () => {
		const games = [QUIZ, RATE, LOCKED];
		expect(worldGame(games, { game: null, selectedGame: PICKED })).toBe(QUIZ);
		expect(worldGame(games, { game: RUNNING, selectedGame: PICKED })).toBeUndefined();
	});

	it('is none at the choice, and none for a pick that can’t be played here', () => {
		const games = [QUIZ, RATE, LOCKED];
		expect(worldGame(games, { game: null, selectedGame: null })).toBeUndefined();
		expect(
			worldGame(games, { game: null, selectedGame: { id: 'dilemma', options: {} } }),
		).toBeUndefined();
	});

	it('is the place’s one game, where it has only one that can be played', () => {
		expect(worldGame([RATE], { game: null, selectedGame: null })).toBe(RATE);
		expect(worldGame([LOCKED], { game: null, selectedGame: null })).toBeUndefined();
	});
});

describe('the world’s veil', () => {
	it('is deepest at a phone’s foot, then under the words, and lightest where none go', () => {
		for (const shade of [SHADE.worldDeep, SHADE.worldWords, SHADE.worldLight]) {
			expect(shade.color).toBe('#000000');
		}
		expect(SHADE.worldDeep.alpha).toBeGreaterThan(SHADE.worldWords.alpha);
		expect(SHADE.worldWords.alpha).toBeGreaterThan(SHADE.worldLight.alpha);
	});

	it.each(listedGames(GAMES).map(({ id, entry: { card } }) => [id, card.color] as const))(
		'lets the lobby’s words read on %s’s world, its color %s',
		(_, color) => {
			const under = veiled(PALETTE[color], SHADE.worldWords.alpha);
			// Its words, who picked the game and the notes under the count, and the game's line.
			for (const words of [COLOR.text, COLOR.muted, COLOR.primary]) {
				expect(contrast(words, under), words).toBeGreaterThanOrEqual(4.5);
			}
		},
	);

	it.each(listedGames(GAMES).map(({ id, entry: { card } }) => [id, card.color] as const))(
		'lets an option chip’s words read on its glass over %s’s world, its color %s',
		(_, color) => {
			const glass = blend(
				SHADE.glass.color,
				SHADE.glass.alpha,
				veiled(PALETTE[color], SHADE.worldWords.alpha),
			);
			// The chip's name, in the muted words, and what the room holds, in the words' own color.
			for (const words of [COLOR.text, COLOR.muted]) {
				expect(contrast(words, glass), words).toBeGreaterThanOrEqual(4.5);
			}
		},
	);
});
