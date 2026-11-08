// The names over the room's members: a layer of the page's own text over the canvas, each name
// moved over its member's head on every frame drawn. The page sets text sharply at any size and on
// any screen, in the player's own font, and a name costs the GPU nothing: a texture of it would
// cost a draw each, blur when the camera comes close and need drawing again for each density.
import { Vector3, type Camera } from 'three';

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

/** Shows one name: an avatar's id, its name, whether it's away, and the spot over its head. */
export type ShowName = (
	key: number,
	name: string,
	away: boolean,
	x: number,
	y: number,
	z: number,
) => void;

export interface Labels {
	/**
	 * Shows the names that `each` gives, and only those, each over its spot as `camera` sees it on
	 * a canvas `width` × `height` CSS pixels.
	 */
	update(camera: Camera, width: number, height: number): void;
	/** Takes the names off the page. */
	dispose(): void;
}

/** How far an away member's name fades, as they dim. */
const AWAY_OPACITY = '0.6';

interface Tag {
	readonly element: HTMLElement;
	name: string;
	away: boolean;
	/** Where it was last put, rounded to the pixel, or NaN while hidden. */
	x: number;
	y: number;
	/** The update that last showed it. */
	seen: number;
}

/**
 * The names over the avatars, in a layer over the canvas in `host`, which is positioned: each name
 * that `each` calls back with. The layer lets every tap through to the canvas, and screen readers
 * skip it.
 */
export function createLabels(host: HTMLElement, each: (show: ShowName) => void): Labels {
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
	});
	host.append(layer);

	const tags = new Map<number, Tag>();
	const at = new Vector3();
	const spot: ScreenSpot = { x: 0, y: 0 };
	let updates = 0;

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
			maxWidth: '10em',
			padding: '1px 7px',
			borderRadius: '8px',
			background: 'rgba(29, 20, 64, 0.72)',
			color: '#fff',
			fontSize: '13px',
			fontWeight: '600',
			lineHeight: '1.3',
			whiteSpace: 'nowrap',
			overflow: 'hidden',
			textOverflow: 'ellipsis',
			willChange: 'transform',
		});
		layer.append(element);
		tag = { element, name: '', away: false, x: Number.NaN, y: Number.NaN, seen: 0 };
		tags.set(key, tag);
		return tag;
	};

	return {
		update(camera, width, height) {
			updates++;
			each((key, name, away, x, y, z) => {
				const tag = tagFor(key);
				tag.seen = updates;
				if (tag.name !== name) {
					tag.name = name;
					// Text, never markup: a name is whatever the player typed.
					tag.element.textContent = name;
				}
				if (tag.away !== away) {
					tag.away = away;
					tag.element.style.opacity = away ? AWAY_OPACITY : '';
				}
				if (!screenSpot(camera, at.set(x, y, z), width, height, spot)) {
					if (!Number.isNaN(tag.x)) tag.element.style.display = 'none';
					tag.x = tag.y = Number.NaN;
					return;
				}
				// Whole pixels keep the text sharp, and a name standing still costs no style change.
				const px = Math.round(spot.x);
				const py = Math.round(spot.y);
				if (px === tag.x && py === tag.y) return;
				if (Number.isNaN(tag.x)) tag.element.style.display = '';
				tag.x = px;
				tag.y = py;
				tag.element.style.transform = `translate(${px}px, ${py}px) translate(-50%, -100%)`;
			});
			for (const [key, tag] of tags) {
				if (tag.seen === updates) continue;
				tag.element.remove();
				tags.delete(key);
			}
		},
		dispose() {
			layer.remove();
			tags.clear();
		},
	};
}
