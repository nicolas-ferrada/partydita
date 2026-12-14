/// <reference types="vite/client" />
// The wheel a public room's lobby shows, drawn to HTML: a slice for each game in its card's color,
// with its scene on it, under the pointer, one picture to screen readers, named by the games it
// holds, with nothing to press or reach; and its turn, which its styles hold back with less motion.
// How big it's drawn, and its turn, take a browser's: the tests check what's there to draw.
import { PALETTE } from '@partydita/game-kit/palette';
import { render } from 'svelte/server';
import { compile } from 'svelte/compiler';
import { describe, expect, it } from 'vitest';
import { fakeScene } from '../fixtures';
import { POINTER } from '../wheelArt';
import type { WheelGame } from './wheelSlices';
import LobbyWheel from './LobbyWheel.svelte';
import source from './LobbyWheel.svelte?raw';

const GAMES: readonly WheelGame[] = (
	[
		['impostor', 'pink'],
		['quiz', 'mint'],
		['twenty_one', 'red'],
	] as const
).map(([id, color]) => ({ id, card: { color, scene: fakeScene(id) } }));

const LABEL = 'A wheel with Who lies, Trivia night and Cards to 21';

/** The wheel's HTML, without the markers Svelte leaves for hydration. */
const draw = (games: readonly WheelGame[] = GAMES): string =>
	render(LobbyWheel, { props: { games, label: LABEL } }).body.replace(/<!--.*?-->/gs, '');

/** The SVG that turns, as drawn. */
const turning = (html: string): string =>
	html.match(/<svg class="turn[^"]*"[\s\S]*?<\/svg>/)?.[0] ?? '';

describe('LobbyWheel', () => {
	it('draws a slice for each game, in its card’s color, in their order', () => {
		const fills = [...turning(draw()).matchAll(/<path d="M0,0[^"]*" fill="([^"]+)"/g)].map(
			([, fill]) => fill,
		);
		expect(fills).toEqual(GAMES.map(({ card }) => PALETTE[card.color]));
		expect(turning(draw(GAMES.slice(0, 2)))).not.toContain(PALETTE.red);
	});

	it('draws each game’s scene on its slice, as it turns, with its tile’s soft light behind it', () => {
		const wheel = turning(draw());
		const scenes = [...wheel.matchAll(/data-game="([^"]+)"/g)].map(([, id]) => id);
		expect(scenes).toEqual(GAMES.map(({ id }) => id));
		expect(wheel.match(/<g transform="rotate\([^"]*"><circle class="glow/g)).toHaveLength(3);
	});

	it('keeps the pointer and the hub still, over the wheel', () => {
		const html = draw();
		expect(turning(html)).not.toContain(POINTER);
		expect(html.indexOf(POINTER)).toBeGreaterThan(html.indexOf(turning(html)));
	});

	it('is one picture to screen readers, named by the games it holds, and nothing to press or reach', () => {
		const html = draw();
		expect(html.match(/role="img"/g)).toHaveLength(1);
		expect(html).toMatch(new RegExp(`<div class="wheel[^"]*" role="img" aria-label="${LABEL}"`));
		// What it draws is the picture's alone.
		for (const svg of html.match(/<svg[^>]*>/g) ?? []) {
			expect(svg).toContain('aria-hidden="true"');
			expect(svg).toContain('focusable="false"');
		}
		expect(html).not.toMatch(/<(button|a|input|select|textarea)[\s>]/);
		expect(html).not.toMatch(/tabindex|onclick/);
	});

	it('turns only where the player hasn’t asked for less motion', () => {
		const css = compile(source, { filename: 'LobbyWheel.svelte', css: 'external' }).css?.code ?? '';
		const allowed =
			/@media \(prefers-reduced-motion: no-preference\)\s*\{([^{}]*\{[^{}]*\})*\s*\}/g;
		const inside = css.match(allowed) ?? [];
		expect(inside.join('')).toMatch(/animation:[^;]*\binfinite\b/);
		// No turn anywhere else.
		expect(css.replace(allowed, '')).not.toMatch(/animation\s*:/);
	});
});
