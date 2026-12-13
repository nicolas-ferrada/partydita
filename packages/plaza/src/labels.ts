// The names over the room's members: a layer of the page's own text over the canvas, each name
// moved over its member's head on every frame drawn. The page sets text sharply at any size and on
// any screen, in the player's own font, and a name costs the GPU nothing: a texture of it would
// cost a draw each, blur when the camera comes close and need drawing again for each density. The
// names of those at a table are placed so that none covers another (nameStack.ts), and each glides
// to a new place rather than jump there. On a big screen, where the page draws its interface bigger
// but the canvas keeps the screen's own pixels, they're set as much bigger, and placed as they would
// be at the interface's own size. A member of Partydita's team has the team's mark on a chip before
// their name, in the client's words, and the room's host an icon before both, the crown, where a long
// name cut short never cuts them.
import { ICONS, type IconName } from '@partydita/ui/icons';
import { COLOR } from '@partydita/ui/theme';
import { Vector3, type Camera } from 'three';
import { stackNames, type NameTag, type Placed } from './nameStack';

/** Where a name goes on the canvas, in CSS pixels from its top left corner. */
export interface ScreenSpot {
	x: number;
	y: number;
}

/**
 * Writes where (x, y, z) shows on a canvas `width` × `height` CSS pixels, as `camera` sees it, into
 * `out`. Returns false when it's behind the camera, or past its far plane, where no name shows.
 */
export function screenSpot(
	camera: Camera,
	at: Vector3,
	width: number,
	height: number,
	out: ScreenSpot,
): boolean {
	const ndc = at.project(camera);
	if (!(ndc.z >= -1 && ndc.z <= 1)) return false;
	out.x = ((ndc.x + 1) / 2) * width;
	out.y = ((1 - ndc.y) / 2) * height;
	return true;
}

/**
 * Shows one name: an avatar's id, its name, whether it's away, the spot over its head, whether it's
 * placed with the others at a table so that none covers another, rather than where it hangs, the
 * words of the mark on a chip before it, if it has one, and the chrome's icon before both, if it has
 * one.
 */
export type ShowName = (
	key: number,
	name: string,
	away: boolean,
	x: number,
	y: number,
	z: number,
	stack: boolean,
	mark?: string,
	icon?: IconName,
) => void;

/**
 * The part of the canvas the names placed at a table show in, in CSS pixels, and whether they're set
 * at the band's size there.
 */
export interface NameArea {
	readonly left: number;
	readonly right: number;
	readonly top: number;
	readonly band: boolean;
}

/**
 * How big a name is set, in CSS pixels: on the page, and on the band a game shrinks the strip to,
 * where those seated show small and twelve names stack over them in three rows.
 */
export const NAME_SIZE = 13;
export const BAND_NAME_SIZE = 11;

/**
 * How a name's line is spaced, how far its text keeps from its top and foot, its sides, and how round
 * its corners are, in CSS pixels at the interface's own size.
 */
const LINE = 1.3;
const PAD_Y = 1;
const PAD = 7;
const RADIUS = 8;

/** How tall a name set `size` CSS pixels big is, in CSS pixels. */
export const nameTall = (size: number): number => size * LINE + 2 * PAD_Y;

export interface Labels {
	/**
	 * Shows the names that `each` gives, and only those, each over its spot as `camera` sees it on
	 * a canvas `width` × `height` CSS pixels, those placed at a table within `area`, the whole canvas
	 * when left out. `dt` is the frame's step, in seconds, by which a name glides to a new place.
	 */
	update(camera: Camera, width: number, height: number, dt: number, area?: NameArea): void;
	/**
	 * Sets the names `scale` times as big as NAME_SIZE says, with their padding, their corners and
	 * how far apart and how fast they're placed: how many of the canvas's CSS pixels each of the
	 * interface's takes, as on a big screen, where the page draws its interface bigger and the canvas
	 * keeps the screen's own pixels. 1 until it's set; it shows from the next update.
	 */
	setScale(scale: number): void;
	/** Takes the names off the page. */
	dispose(): void;
}

/** How far an away member's name fades, as they dim. */
const AWAY_OPACITY = '0.6';

/** The widest a name's text goes. */
const WIDEST = '10em';

/** The namespace an icon's elements are made in. */
const SVG = 'http://www.w3.org/2000/svg';

/**
 * How fast a name at a table glides to a new place, in CSS pixels a second: a row in about a sixth
 * of a second, a few pixels a frame.
 */
const GLIDE = 120;

interface Tag {
	readonly element: HTMLElement;
	name: string;
	mark: string | undefined;
	icon: IconName | undefined;
	away: boolean;
	/** Where it was last put, rounded to the pixel, or NaN while hidden. */
	x: number;
	y: number;
	/** How wide it is whole, as the page set it, or NaN until it's measured. */
	width: number;
	/** How wide it was cut short to, or NaN while whole. */
	cut: number;
	/**
	 * Where it shows, gliding to where it's placed; the spot it hung from last, and where it was
	 * placed last: each NaN while hidden.
	 */
	shownX: number;
	shownY: number;
	spotX: number;
	spotY: number;
	toX: number;
	toY: number;
	/** The update that last showed it. */
	seen: number;
}

/**
 * The names over the avatars, in a layer over the canvas in `host`, which is positioned: each name
 * that `each` calls back with. The layer lets every tap through to the canvas, and screen readers
 * skip it. With `reducedMotion`, a name goes to a new place at once rather than glide there.
 */
export function createLabels(
	host: HTMLElement,
	reducedMotion: boolean,
	each: (show: ShowName) => void,
): Labels {
	const page = host.ownerDocument;
	const layer = page.createElement('div');
	layer.setAttribute('aria-hidden', 'true');
	Object.assign(layer.style, {
		position: 'absolute',
		left: '0',
		top: '0',
		width: '100%',
		height: '100%',
		overflow: 'hidden',
		pointerEvents: 'none',
		fontSize: `${NAME_SIZE}px`,
	});
	let band = false;
	// How many of the canvas's pixels each of the interface's takes, which the names are set at; and
	// the one asked for, from the next update.
	let scale = 1;
	let askedScale = 1;
	host.append(layer);

	const tags = new Map<number, Tag>();
	const at = new Vector3();
	const spot: ScreenSpot = { x: 0, y: 0 };
	let updates = 0;

	// Where the names at a table were placed last, which they keep while it still fits.
	let stacked = new Map<number, Placed>();
	// What they were placed by last, to the pixel.
	let placedBy = '';

	/** Sizes the box round `element`'s text at the names' scale. */
	const pad = (element: HTMLElement): void => {
		element.style.padding = `${PAD_Y * scale}px ${PAD * scale}px`;
		element.style.borderRadius = `${RADIUS * scale}px`;
	};

	const tagFor = (key: number): Tag => {
		let tag = tags.get(key);
		if (tag) return tag;
		const element = page.createElement('div');
		// A name in a language written right to left reads that way.
		element.dir = 'auto';
		Object.assign(element.style, {
			position: 'absolute',
			left: '0',
			top: '0',
			display: 'none',
			maxWidth: WIDEST,
			background: 'rgba(29, 20, 64, 0.72)',
			color: '#fff',
			fontSize: '1em',
			fontWeight: '600',
			lineHeight: String(LINE),
			whiteSpace: 'nowrap',
			overflow: 'hidden',
			textOverflow: 'ellipsis',
			willChange: 'transform',
		});
		pad(element);
		layer.append(element);
		tag = {
			element,
			name: '',
			mark: undefined,
			icon: undefined,
			away: false,
			x: Number.NaN,
			y: Number.NaN,
			width: Number.NaN,
			cut: Number.NaN,
			shownX: Number.NaN,
			shownY: Number.NaN,
			spotX: Number.NaN,
			spotY: Number.NaN,
			toX: Number.NaN,
			toY: Number.NaN,
			seen: 0,
		};
		tags.set(key, tag);
		return tag;
	};

	/** The chip of a name's mark, in the team's colors, a little smaller than the name. */
	const markOf = (words: string): HTMLElement => {
		const chip = page.createElement('span');
		chip.textContent = words;
		Object.assign(chip.style, {
			marginInlineEnd: '0.35em',
			padding: '0 0.4em',
			borderRadius: '0.6em',
			background: COLOR.tip,
			color: COLOR.ink,
			fontSize: '0.8em',
			fontWeight: '700',
		});
		return chip;
	};

	/**
	 * One of the chrome's icons, drawn in its round strokes as the page's own icons are, in the
	 * primary's yellow, as the room's panel draws the host's crown, a little taller than the name's
	 * letters.
	 */
	const iconOf = (name: IconName): SVGSVGElement => {
		const svg = page.createElementNS(SVG, 'svg');
		svg.setAttribute('viewBox', '0 0 24 24');
		Object.assign(svg.style, {
			width: '1.15em',
			height: '1.15em',
			marginInlineEnd: '0.3em',
			verticalAlign: '-0.2em',
			fill: 'none',
			stroke: COLOR.primary,
			strokeWidth: '2',
			strokeLinecap: 'round',
			strokeLinejoin: 'round',
		});
		for (const d of ICONS[name]) {
			const path = page.createElementNS(SVG, 'path');
			path.setAttribute('d', d);
			svg.append(path);
		}
		return svg;
	};

	/** Puts `tag` with its foot's middle at (x, y), showing it if it was hidden. */
	const put = (tag: Tag, x: number, y: number): void => {
		// Whole pixels keep the text sharp, and a name standing still costs no style change.
		const px = Math.round(x);
		const py = Math.round(y);
		if (px === tag.x && py === tag.y) return;
		if (Number.isNaN(tag.x)) tag.element.style.display = '';
		tag.x = px;
		tag.y = py;
		tag.element.style.transform = `translate(${px}px, ${py}px) translate(-50%, -100%)`;
	};

	/** Cuts `tag` short to `width` in all, or lets it be whole again. */
	const cutTo = (tag: Tag, width: number): void => {
		const cut = width < tag.width ? Math.floor(width) : Number.NaN;
		if (cut === tag.cut || (Number.isNaN(cut) && Number.isNaN(tag.cut))) return;
		tag.cut = cut;
		tag.element.style.maxWidth = Number.isNaN(cut) ? WIDEST : `${cut - 2 * PAD * scale}px`;
	};

	/**
	 * Moves where `tag` shows toward where it's placed, `to`, and puts it there: at once where it
	 * shows anew, as after being hidden, or with less motion; else by GLIDE a second at the names'
	 * scale, besides as far as both its spot, now (`x`, `y`), and its place moved, so that it keeps up
	 * with them as they move on, as with someone walking by or a name held at the space's side, but
	 * never jumps with its place.
	 */
	const glide = (tag: Tag, to: ScreenSpot, x: number, y: number, dt: number): void => {
		const along = Math.min(
			Math.hypot(x - tag.spotX, y - tag.spotY),
			Math.hypot(to.x - tag.toX, to.y - tag.toY),
		);
		const by = GLIDE * scale * dt + along;
		const off = Math.hypot(to.x - tag.shownX, to.y - tag.shownY);
		if (!(off > by) || Number.isNaN(tag.x) || reducedMotion) {
			tag.shownX = to.x;
			tag.shownY = to.y;
		} else {
			tag.shownX += ((to.x - tag.shownX) / off) * by;
			tag.shownY += ((to.y - tag.shownY) / off) * by;
		}
		tag.spotX = x;
		tag.spotY = y;
		tag.toX = to.x;
		tag.toY = to.y;
		put(tag, tag.shownX, tag.shownY);
	};

	return {
		update(camera, width, height, dt, area = { left: 0, right: width, top: 0, band: false }) {
			updates++;
			if (area.band !== band || askedScale !== scale) {
				band = area.band;
				scale = askedScale;
				layer.style.fontSize = `${(band ? BAND_NAME_SIZE : NAME_SIZE) * scale}px`;
				// Every name is measured again at its new size.
				for (const tag of tags.values()) {
					pad(tag.element);
					tag.width = Number.NaN;
				}
			}
			const atTable: (NameTag & { readonly tag: Tag })[] = [];
			each((key, name, away, x, y, z, stack, mark, icon) => {
				const tag = tagFor(key);
				tag.seen = updates;
				if (tag.name !== name || tag.mark !== mark || tag.icon !== icon) {
					tag.name = name;
					tag.mark = mark;
					tag.icon = icon;
					// Text, never markup: a name is whatever the player typed.
					tag.element.textContent = name;
					if (mark !== undefined) tag.element.prepend(markOf(mark));
					if (icon !== undefined) tag.element.prepend(iconOf(icon));
					tag.width = Number.NaN;
				}
				if (tag.away !== away) {
					tag.away = away;
					tag.element.style.opacity = away ? AWAY_OPACITY : '';
				}
				if (!screenSpot(camera, at.set(x, y, z), width, height, spot)) {
					if (!Number.isNaN(tag.x)) tag.element.style.display = 'none';
					tag.x = tag.y = Number.NaN;
					tag.shownX = tag.shownY = tag.spotX = tag.spotY = tag.toX = tag.toY = Number.NaN;
					return;
				}
				if (stack) atTable.push({ key, x: spot.x, y: spot.y, width: 0, tag });
				else {
					cutTo(tag, Infinity);
					tag.shownX = tag.spotX = tag.toX = spot.x;
					tag.shownY = tag.spotY = tag.toY = spot.y;
					put(tag, spot.x, spot.y);
				}
			});
			if (atTable.length > 0) {
				// Each name is measured once, whole, as it's first placed at a table with that name.
				for (const { tag } of atTable) {
					if (!Number.isNaN(tag.width)) continue;
					cutTo(tag, Infinity);
					tag.element.style.display = '';
					tag.width = tag.element.offsetWidth;
					if (Number.isNaN(tag.x)) tag.element.style.display = 'none';
				}
				// Placed again only once something they're placed by has moved a pixel: at a table, the
				// seats they hang from hold still while the camera rests.
				// The scale counts to a thousandth, as the page rounds it.
				const by = [area.left, area.right, area.top, Number(band), scale * 1000]
					.concat(atTable.flatMap(({ key, x, y, tag }) => [key, x, y, tag.width]))
					.map(Math.round)
					.join(' ');
				if (by !== placedBy) {
					placedBy = by;
					// In the interface's own pixels, as at its own size: the names, the gaps between them
					// and the space they show in all grow alike, and they keep where they were as it
					// changes.
					stacked = stackNames(
						atTable.map(({ key, x, y, tag }) => ({
							key,
							x: x / scale,
							y: y / scale,
							width: tag.width / scale,
						})),
						{
							left: area.left / scale,
							right: area.right / scale,
							top: area.top / scale,
							height: nameTall(band ? BAND_NAME_SIZE : NAME_SIZE),
						},
						stacked,
					);
				}
				for (const { key, x, y, tag } of atTable) {
					const placed = stacked.get(key);
					if (!placed) continue;
					cutTo(tag, placed.width * scale);
					glide(tag, { x: placed.x * scale, y: placed.y * scale }, x, y, dt);
				}
			}
			for (const [key, tag] of tags) {
				if (tag.seen === updates) continue;
				tag.element.remove();
				tags.delete(key);
			}
		},
		setScale(next) {
			askedScale = next;
		},
		dispose() {
			layer.remove();
			tags.clear();
		},
	};
}
