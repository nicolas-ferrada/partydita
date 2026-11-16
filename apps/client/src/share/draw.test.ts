// Drawing the image on the device: the font loaded before anything is drawn, a 1080 × 1920 canvas
// for a game's story and a 1080 × 1350 one for the night's postcard, a photo that doesn't come drawn
// as the initial, the logo or the app's name, the PNG of it, and the canvas let go whether it made
// one or not.
import type { Timers } from '@partydita/core';
import { ICONS } from '@partydita/game-kit/icons';
import { avatarPhotoPath } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { drawImage, type Canvas, type DrawTools } from './draw';
import type { Pen, Picture } from './paint';
import { planOf } from './plan';

const PODIUM = [
	{ id: 'ana', name: 'Ana', avatar: 'u:3', points: '15 points', place: 1 },
	{ id: 'beto', name: 'Beto', avatar: null, points: '12 points', place: 2 },
];

const WORDS = {
	game: 'Impostor',
	line: 'Play free at partydita.com',
	app: 'Partydita',
	locale: 'en',
};

const CARD = planOf({ podium: PODIUM }, WORDS);

const NIGHT = planOf(
	{
		podium: PODIUM,
		night: {
			title: 'Game night',
			since: new Date(2026, 10, 14, 21).getTime(),
			group: [...PODIUM, { id: 'caro', name: 'Caro', avatar: null }],
			awards: [
				{
					icon: ICONS.star,
					teases: false,
					game: 'Rate',
					title: 'Mind Reader',
					line: '4 exact guesses',
					winners: [{ id: 'caro', name: 'Caro', avatar: null }],
				},
			],
		},
	},
	WORDS,
);

const LOGO: Picture = { source: {} as CanvasImageSource, width: 724, height: 192 };
const PNG = { size: 1234 } as Blob;

const NO_TIMERS: Timers = { setTimeout: () => 0, clearTimeout() {} };

/** Tools that record what's done, in order, with the font coming once the test says. */
function fakeTools({ png = () => Promise.resolve(PNG), logo = true } = {}) {
	const done: string[] = [];
	let fontsIn: () => void = () => {};
	const canvases: { width: number; height: number; freed: boolean }[] = [];
	const pen = new Proxy({} as Record<string | symbol, unknown>, {
		get(_target, key) {
			if (key === 'measureText') return (text: string) => ({ width: text.length * 10 });
			if (key === 'fillText') return (text: string) => void done.push(`text ${text}`);
			if (key === 'drawImage') return () => void done.push('picture');
			if (key === 'createLinearGradient' || key === 'createRadialGradient')
				return () => ({ addColorStop() {} });
			return () => {};
		},
		set: () => true,
	}) as unknown as Pen;
	const tools: DrawTools = {
		canvas(width, height): Canvas {
			const made = { width, height, freed: false };
			canvases.push(made);
			done.push(`canvas ${width}x${height}`);
			return {
				pen,
				png,
				free: () => void (made.freed = true),
			};
		},
		path: (d) => ({ d }) as unknown as Path2D,
		fonts: (text) => {
			done.push(
				`fonts for ${text.includes('Ana') && text.includes('Impostor') ? 'the card' : text}`,
			);
			return new Promise((resolve) => {
				fontsIn = () => {
					done.push('fonts in');
					resolve();
				};
			});
		},
		picture: (src) => {
			done.push(`load ${src}`);
			return Promise.resolve(src === 'logo.png' && logo ? LOGO : null);
		},
		logo: 'logo.png',
		timers: NO_TIMERS,
	};
	return { tools, done, canvases, fontsIn: () => fontsIn() };
}

const settled = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('drawImage', () => {
	it('loads the font for the card’s words before it draws a thing, on a 1080 × 1920 canvas', async () => {
		const { tools, done, canvases, fontsIn } = fakeTools();
		const drawn = drawImage(CARD, tools);
		await settled();
		expect(done.some((step) => step.startsWith('canvas') || step.startsWith('text'))).toBe(false);
		fontsIn();
		expect(await drawn).toBe(PNG);
		expect(done.indexOf('fonts in')).toBeLessThan(done.indexOf('canvas 1080x1920'));
		expect(canvases).toEqual([{ width: 1080, height: 1920, freed: true }]);
		expect(done).toContain('fonts for the card');
		expect(done).toContain('text Impostor');
	});

	it('draws a photo that doesn’t load as the initial, and the logo once it’s loaded', async () => {
		const { tools, done, fontsIn } = fakeTools();
		const drawn = drawImage(CARD, tools);
		fontsIn();
		await drawn;
		expect(done).toContain(`load ${avatarPhotoPath('ana', '3')}`);
		expect(done).toContain('text A');
		// The logo, the one picture that came.
		expect(done.filter((step) => step === 'picture')).toHaveLength(1);
		expect(done).not.toContain('text Partydita');
	});

	it('writes the app’s name where the logo didn’t load', async () => {
		const { tools, done, fontsIn } = fakeTools({ logo: false });
		const drawn = drawImage(CARD, tools);
		fontsIn();
		await drawn;
		expect(done).toContain('text Partydita');
	});

	it('lets the canvas go where the browser can’t make the PNG, and rejects', async () => {
		const { tools, canvases, fontsIn } = fakeTools({
			png: () => Promise.reject(new Error('No PNG')),
		});
		const drawn = drawImage(CARD, tools);
		fontsIn();
		await expect(drawn).rejects.toThrow('No PNG');
		expect(canvases[0]?.freed).toBe(true);
	});

	it('draws the night’s postcard on a 1080 × 1350 canvas, with everyone’s face and its words', async () => {
		const { tools, done, canvases, fontsIn } = fakeTools();
		const drawn = drawImage(NIGHT, tools);
		fontsIn();
		expect(await drawn).toBe(PNG);
		expect(canvases).toEqual([{ width: 1080, height: 1350, freed: true }]);
		for (const text of ['A', 'B', 'C', 'Caro', 'Mind Reader', 'Game night', 'November 14, 2026']) {
			expect(done, text).toContain(`text ${text}`);
		}
	});
});
