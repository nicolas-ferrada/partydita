// Draws an image to share on the device, from its plan: the app's font loaded for its words, the
// logo and each avatar's picture fetched, then laid out, as a game's story or the night's postcard,
// and painted on a canvas, made a PNG, and the canvas let go. Nothing of it goes to a server: the
// pictures are the page's own, the logo, the players' photos, which the API serves on the page's
// origin, and the portraits the page rendered. A picture that doesn't come draws as the initial, and
// the logo as the app's name.
import type { Timers } from '@partydita/core';
import type { SharedPerson } from '@partydita/game-kit/share';
import type { Portraits } from '@partydita/ui';
import { facesOf } from './faces';
import logo from './logo-share.png';
import { fontOf, paint, type Drawing, type Pen, type Picture } from './paint';
import type { Look, Measure } from './pieces';

/** An image to draw: its size, everyone whose face it shows, every word it draws, and its layout. */
export interface ImagePlan {
	/** Its size in the layout's units, and how many pixels each one is. */
	readonly size: { readonly width: number; readonly height: number; readonly scale: number };
	readonly people: readonly SharedPerson[];
	/** Every word it draws, for the font to load their letters. */
	readonly texts: string;
	/** Lays it out, once its faces, its logo and its type are in. */
	readonly lay: (look: Look) => Drawing;
}

/** A canvas to draw on, and what it makes of it. */
export interface Canvas {
	readonly pen: Pen;
	/** The PNG of what's drawn, or a rejection where the browser can't make one. */
	png(): Promise<Blob>;
	/** Lets go of its pixels, which a 1080 × 1920 canvas holds a lot of. */
	free(): void;
}

/** What drawing an image uses of the page, so that tests can stand in for it. */
export interface DrawTools {
	/** A canvas of `width` × `height` pixels, or a throw where the browser has none. */
	readonly canvas: (width: number, height: number) => Canvas;
	/** A path from SVG data, for an icon. */
	readonly path: (d: string) => Path2D;
	/** Loads the app's font in the weights the image draws, for the letters of `text`. */
	readonly fonts: (text: string) => Promise<void>;
	/** Loads the picture at `src`, and settles with null where it fails or doesn't come in time. */
	readonly picture: (src: string) => Promise<Picture | null>;
	/** The logo's address. */
	readonly logo: string;
	/** The 3D characters' portraits, as the app renders them for every avatar. */
	readonly portraits?: Portraits | undefined;
	readonly timers: Timers;
}

/** The weights the story draws its words in. */
const WEIGHTS = [600, 700, 800, 900] as const;

// How long the font and a picture may take, each, before the image draws without them: the
// system's font, an initial, the app's name.
const FONT_WAIT_MS = 3_000;
const PICTURE_WAIT_MS = 5_000;

/** The PNG of `plan`, at its size in pixels. Rejects where the page can't draw it. */
export async function drawImage(plan: ImagePlan, tools: DrawTools): Promise<Blob> {
	const [, logoPicture, faces] = await Promise.all([
		tools.fonts(plan.texts),
		tools.picture(tools.logo),
		facesOf(plan.people, tools),
	]);
	const { width, height, scale } = plan.size;
	const canvas = tools.canvas(width * scale, height * scale);
	try {
		const { pen } = canvas;
		const measure: Measure = (text, weight, size) => {
			pen.font = fontOf(weight, size);
			return pen.measureText(text).width;
		};
		paint(pen, plan.lay({ faces, logo: logoPicture, measure }), tools.path);
		return await canvas.png();
	} finally {
		canvas.free();
	}
}

/** Settles with `promise`'s value, or with `late` once `ms` have passed, whichever comes first. */
function within<Value>(
	promise: Promise<Value>,
	ms: number,
	late: Value,
	timers: Timers,
): Promise<Value> {
	return new Promise((resolve) => {
		const timer = timers.setTimeout(() => resolve(late), ms);
		promise.then(
			(value) => {
				timers.clearTimeout(timer);
				resolve(value);
			},
			() => {
				timers.clearTimeout(timer);
				resolve(late);
			},
		);
	});
}

/** The page's own tools, with the app's portraits. */
export function pageTools(
	document: Document,
	timers: Timers,
	portraits: Portraits | undefined,
): DrawTools {
	return {
		canvas(width, height) {
			const element = document.createElement('canvas');
			element.width = width;
			element.height = height;
			const pen = element.getContext('2d');
			if (!pen) throw new Error('No 2D canvas');
			return {
				pen,
				png: () =>
					new Promise((resolve, reject) => {
						element.toBlob(
							(blob) => (blob ? resolve(blob) : reject(new Error('No PNG'))),
							'image/png',
						);
					}),
				free() {
					element.width = 0;
					element.height = 0;
				},
			};
		},
		path: (d) => new Path2D(d),
		fonts: (text) =>
			within(
				Promise.all(WEIGHTS.map((weight) => document.fonts.load(fontOf(weight, 20), text))).then(
					() => {},
				),
				FONT_WAIT_MS,
				undefined,
				timers,
			),
		picture: (src) => {
			const image = document.createElement('img');
			const loaded = new Promise<Picture | null>((resolve) => {
				image.onload = () =>
					resolve({ source: image, width: image.naturalWidth, height: image.naturalHeight });
				image.onerror = () => resolve(null);
			});
			image.decoding = 'async';
			image.src = src;
			return within(loaded, PICTURE_WAIT_MS, null, timers);
		},
		logo,
		portraits,
		timers,
	};
}
