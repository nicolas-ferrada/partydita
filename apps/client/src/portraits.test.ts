import type { Character, CharacterKey } from '@partydita/protocol';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createPortraits, type PortraitPainter, type PortraitsOptions } from './portraits';

const LUNA: Character = { body: 'pink', accessory: 'bow', accent: 'white' };
const BETO: Character = { body: 'teal', accessory: 'crown', accent: 'dark' };
const keyOf = ({ body, accessory, accent }: Character): CharacterKey =>
	`${body}.${accessory}.${accent}`;

/** Lets the portraits' queue run as far as it can. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

/**
 * Portraits with a fake renderer that names each picture after what drew it, how many times it was
 * created and each character it rendered, and pictures' addresses that name them.
 */
function setup(overrides: Partial<PortraitsOptions> = {}) {
	const rendered: string[] = [];
	const drawnFlat: string[] = [];
	let created = 0;
	let disposed = 0;
	let lose: (() => void) | undefined;
	const painter: PortraitPainter = {
		render: async (character) => {
			rendered.push(keyOf(character));
			return new Blob([`3d:${keyOf(character)}`]);
		},
		dispose: () => void (disposed += 1),
	};
	const options: PortraitsOptions = {
		paint3D: async (onLost) => {
			created += 1;
			lose = onLost;
			return painter;
		},
		drawFlat: async (character) => {
			drawnFlat.push(keyOf(character));
			return new Blob([`flat:${keyOf(character)}`]);
		},
		// An address per picture, which a test reads back as what was drawn.
		address: (picture) => `blob:${pictures.push(picture) - 1}`,
		idle: async () => {},
		...overrides,
	};
	const pictures: Blob[] = [];
	const portraits = createPortraits(options);
	/** What `src` shows, as its picture's text. */
	const shown = async (src: string | null): Promise<string | null> =>
		src === null ? null : ((await pictures[Number(src.slice(5))]?.text()) ?? null);
	/** An avatar showing `character`: each address it was given, in order. */
	const avatar = (character: Character) => {
		const given: (string | null)[] = [];
		const stop = portraits.watch(keyOf(character), character, (src) => void given.push(src));
		return { given, stop };
	};
	return {
		portraits,
		painter,
		rendered,
		drawnFlat,
		avatar,
		shown,
		created: () => created,
		disposed: () => disposed,
		lose: () => lose?.(),
	};
}

afterEach(() => {
	vi.restoreAllMocks();
});

describe('createPortraits', () => {
	it('renders a character’s portrait once, however many avatars show it, and shows them all the same', async () => {
		const { portraits, avatar, rendered, shown } = setup();
		const bar = avatar(LUNA);
		const panel = avatar(LUNA);
		portraits.setMode('3d');
		await settle();
		const game = avatar(LUNA);
		expect(rendered).toEqual([keyOf(LUNA)]);
		expect(bar.given).toEqual([null, 'blob:0']);
		expect(panel.given).toEqual([null, 'blob:0']);
		// One that comes after it's rendered shows it at once.
		expect(game.given).toEqual(['blob:0']);
		expect(await shown('blob:0')).toBe(`3d:${keyOf(LUNA)}`);
	});

	it('renders nothing until it’s told how, and the initial shows meanwhile', async () => {
		const { portraits, avatar, rendered, drawnFlat, created } = setup();
		const bar = avatar(LUNA);
		await settle();
		expect(bar.given).toEqual([null]);
		expect(rendered).toEqual([]);
		expect(drawnFlat).toEqual([]);
		expect(created()).toBe(0);
		portraits.setMode('3d');
		await settle();
		expect(bar.given).toEqual([null, 'blob:0']);
	});

	it('uses one renderer for every character, one portrait at a time, each in an idle moment', async () => {
		const idles: (() => void)[] = [];
		const { portraits, avatar, rendered, created } = setup({
			idle: () => new Promise((resolve) => idles.push(() => resolve())),
		});
		avatar(LUNA);
		avatar(BETO);
		portraits.setMode('3d');
		await settle();
		expect(rendered).toEqual([]);
		idles.shift()?.();
		await settle();
		expect(rendered).toEqual([keyOf(LUNA)]);
		idles.shift()?.();
		await settle();
		expect(rendered).toEqual([keyOf(LUNA), keyOf(BETO)]);
		expect(created()).toBe(1);
	});

	it('draws flat, and never fetches the renderer, where 3D can’t', async () => {
		const { portraits, avatar, drawnFlat, created, shown } = setup();
		const bar = avatar(LUNA);
		portraits.setMode('flat');
		await settle();
		expect(drawnFlat).toEqual([keyOf(LUNA)]);
		expect(created()).toBe(0);
		expect(await shown(bar.given.at(-1) ?? null)).toBe(`flat:${keyOf(LUNA)}`);
	});

	it('keeps a portrait as it was rendered when the way changes', async () => {
		const { portraits, avatar, rendered, drawnFlat } = setup();
		avatar(LUNA);
		portraits.setMode('flat');
		await settle();
		portraits.setMode('3d');
		const later = avatar(LUNA);
		avatar(BETO);
		await settle();
		expect(drawnFlat).toEqual([keyOf(LUNA)]);
		expect(rendered).toEqual([keyOf(BETO)]);
		expect(later.given).toEqual(['blob:0']);
	});

	it('draws flat from then on when the renderer can’t start, without trying it again', async () => {
		vi.spyOn(console, 'warn').mockImplementation(() => {});
		let tries = 0;
		const { portraits, avatar, drawnFlat } = setup({
			paint3D: async () => {
				tries += 1;
				throw new Error('No WebGL2');
			},
		});
		avatar(LUNA);
		avatar(BETO);
		portraits.setMode('3d');
		await settle();
		expect(drawnFlat).toEqual([keyOf(LUNA), keyOf(BETO)]);
		expect(tries).toBe(1);
	});

	it('draws flat from then on once the renderer’s context is lost, and lets it go', async () => {
		vi.spyOn(console, 'warn').mockImplementation(() => {});
		const { portraits, avatar, rendered, drawnFlat, lose, disposed } = setup();
		avatar(LUNA);
		portraits.setMode('3d');
		await settle();
		lose();
		await settle();
		avatar(BETO);
		await settle();
		expect(rendered).toEqual([keyOf(LUNA)]);
		expect(drawnFlat).toEqual([keyOf(BETO)]);
		expect(disposed()).toBe(1);
	});

	it('draws one flat when it fails in 3D, and the next in 3D again', async () => {
		vi.spyOn(console, 'warn').mockImplementation(() => {});
		const { portraits, painter, avatar, rendered, drawnFlat } = setup();
		const render = painter.render;
		painter.render = async () => {
			painter.render = render;
			throw new Error('Could not encode');
		};
		avatar(LUNA);
		avatar(BETO);
		portraits.setMode('3d');
		await settle();
		expect(drawnFlat).toEqual([keyOf(LUNA)]);
		expect(rendered).toEqual([keyOf(BETO)]);
	});

	it('keeps the initial while the flat drawing’s code comes, and draws one at a time once it’s there', async () => {
		let arrive: () => void = () => {};
		const code = new Promise<void>((resolve) => (arrive = resolve));
		const drawing: string[] = [];
		const { portraits, avatar, shown } = setup({
			drawFlat: async (character) => {
				drawing.push(keyOf(character));
				await code;
				return new Blob([`flat:${keyOf(character)}`]);
			},
		});
		const luna = avatar(LUNA);
		const beto = avatar(BETO);
		portraits.setMode('flat');
		await settle();
		expect(luna.given).toEqual([null]);
		expect(beto.given).toEqual([null]);
		expect(drawing).toEqual([keyOf(LUNA)]);
		arrive();
		await settle();
		expect(luna.given).toEqual([null, 'blob:0']);
		expect(beto.given).toEqual([null, 'blob:1']);
		expect(drawing).toEqual([keyOf(LUNA), keyOf(BETO)]);
		expect(await shown('blob:1')).toBe(`flat:${keyOf(BETO)}`);
	});

	it('keeps the initial for a portrait that can’t be drawn at all, and draws the next', async () => {
		vi.spyOn(console, 'warn').mockImplementation(() => {});
		const { portraits, avatar } = setup({
			drawFlat: async (character) => {
				if (character === LUNA) throw new Error('The flat drawing’s code didn’t come');
				return new Blob(['flat']);
			},
		});
		const luna = avatar(LUNA);
		const beto = avatar(BETO);
		portraits.setMode('flat');
		await settle();
		expect(luna.given).toEqual([null]);
		expect(beto.given).toEqual([null, 'blob:0']);
	});

	it('waits again while it’s told to, and goes on from where it was', async () => {
		const { portraits, avatar, rendered } = setup();
		avatar(LUNA);
		portraits.setMode('3d');
		await settle();
		portraits.setMode('wait');
		avatar(BETO);
		await settle();
		expect(rendered).toEqual([keyOf(LUNA)]);
		portraits.setMode('3d');
		await settle();
		expect(rendered).toEqual([keyOf(LUNA), keyOf(BETO)]);
	});

	it('tells an avatar nothing more once it stops watching, and still renders the portrait', async () => {
		const { portraits, avatar, rendered } = setup();
		const bar = avatar(LUNA);
		bar.stop();
		portraits.setMode('3d');
		await settle();
		expect(bar.given).toEqual([null]);
		expect(rendered).toEqual([keyOf(LUNA)]);
	});
});
