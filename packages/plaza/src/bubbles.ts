// The quick phrases said in the plaza: each in a bubble over whoever said it, over their name where
// one hangs, in a layer of the page's own text over the canvas, as the names are (labels.ts), moved
// there on every frame drawn. A bubble stays whole within the part of the canvas that shows, rather
// than leave it at the top of a strip, and holds the text it's given: the client says which words,
// in its player's language, and for how long.
import { Vector3, type Camera } from 'three';
import { INK } from './kit/palette';
import { screenSpot, type NameArea, type ScreenSpot } from './labels';

/** How big a bubble's words are set, in CSS pixels: on the page, and on a game's band. */
const BUBBLE_SIZE = 14;
const BAND_BUBBLE_SIZE = 12;

/** How far a bubble keeps from what it hangs over, and from the edges of what shows, in pixels. */
const GAP = 4;

/** The widest a bubble's words go before they wrap. */
const WIDEST = '12em';

/** Where a bubble hangs: over a member's or the player's head, and whether a name hangs there. */
export interface BubbleAnchor {
	readonly x: number;
	readonly y: number;
	readonly z: number;
	/** How tall the name that hangs there is, in CSS pixels, or 0 with none. */
	readonly under: number;
}

/**
 * Where a bubble `width` × `height` CSS pixels goes, its foot's middle, over the spot `x`, `y` on
 * the canvas and the `under` pixels of a name there: `gap` over them, as close as fits within
 * `area`, and never past its sides or its top.
 */
export function bubbleSpot(
	x: number,
	y: number,
	under: number,
	width: number,
	height: number,
	area: NameArea,
	gap = GAP,
): ScreenSpot {
	const half = width / 2;
	const left = area.left + gap + half;
	const right = area.right - gap - half;
	return {
		x: left > right ? (area.left + area.right) / 2 : Math.min(right, Math.max(left, x)),
		y: Math.max(area.top + gap + height, y - under - gap),
	};
}

export interface Bubbles {
	/** Shows `text` over `key`, in place of what it showed, or with null, takes its bubble away. */
	say(key: string, text: string | null): void;
	/**
	 * Sets the bubbles `scale` times as big, as the names are, on a screen bigger than the one the
	 * interface is designed at. 1 until it's set.
	 */
	setScale(scale: number): void;
	/**
	 * Puts each bubble over its anchor as `camera` sees it on a canvas `width` × `height` CSS
	 * pixels, within `area`, or hides it where `anchor` gives none, as for someone the plaza doesn't
	 * draw.
	 */
	update(
		camera: Camera,
		width: number,
		height: number,
		area: NameArea,
		anchor: (key: string) => BubbleAnchor | null,
	): void;
	/** Takes the bubbles off the page. */
	dispose(): void;
}

interface Bubble {
	readonly element: HTMLElement;
	/** Its size as the page set its words, or NaN until it's measured. */
	width: number;
	height: number;
	/** Where it was last put, rounded to the pixel, or NaN while hidden. */
	x: number;
	y: number;
}

/**
 * The bubbles, in a layer over the canvas in `host`, which is positioned. The layer lets every tap
 * through to the canvas, and screen readers skip it, as they do the names: the client says the
 * phrases where they can hear them. With `reducedMotion`, a bubble shows at once rather than pop in.
 */
export function createBubbles(host: HTMLElement, reducedMotion: boolean): Bubbles {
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
		fontSize: `${BUBBLE_SIZE}px`,
	});
	host.append(layer);
	let band = false;
	let scale = 1;
	let askedScale = 1;
	const bubbles = new Map<string, Bubble>();
	const at = new Vector3();
	const spot: ScreenSpot = { x: 0, y: 0 };

	const make = (text: string): Bubble => {
		const element = page.createElement('div');
		// Words in a language written right to left read that way.
		element.dir = 'auto';
		Object.assign(element.style, {
			position: 'absolute',
			left: '0',
			top: '0',
			display: 'none',
			maxWidth: WIDEST,
			padding: '0.35em 0.7em',
			borderRadius: '1em',
			background: '#fff',
			color: INK,
			boxShadow: `0 2px 6px ${INK}59`,
			fontSize: '1em',
			fontWeight: '700',
			lineHeight: '1.25',
			textAlign: 'center',
			whiteSpace: 'normal',
			overflowWrap: 'anywhere',
			willChange: 'transform',
		});
		// Text, never markup.
		element.textContent = text;
		if (!reducedMotion && typeof element.animate === 'function') {
			element.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, easing: 'ease-out' });
		}
		layer.append(element);
		return { element, width: Number.NaN, height: Number.NaN, x: Number.NaN, y: Number.NaN };
	};

	const hide = (bubble: Bubble): void => {
		if (!Number.isNaN(bubble.x)) bubble.element.style.display = 'none';
		bubble.x = bubble.y = Number.NaN;
	};

	return {
		say(key, text) {
			bubbles.get(key)?.element.remove();
			bubbles.delete(key);
			if (text !== null) bubbles.set(key, make(text));
		},
		update(camera, width, height, area, anchor) {
			if (area.band !== band || askedScale !== scale) {
				band = area.band;
				scale = askedScale;
				layer.style.fontSize = `${(band ? BAND_BUBBLE_SIZE : BUBBLE_SIZE) * scale}px`;
				for (const bubble of bubbles.values()) bubble.width = bubble.height = Number.NaN;
			}
			for (const [key, bubble] of bubbles) {
				const where = anchor(key);
				if (!where || !screenSpot(camera, at.set(where.x, where.y, where.z), width, height, spot)) {
					hide(bubble);
					continue;
				}
				if (Number.isNaN(bubble.width)) {
					// Measured once, as it first shows at a size: its words don't change.
					bubble.element.style.display = '';
					bubble.width = bubble.element.offsetWidth;
					bubble.height = bubble.element.offsetHeight;
					if (Number.isNaN(bubble.x)) bubble.element.style.display = 'none';
				}
				const placed = bubbleSpot(
					spot.x,
					spot.y,
					where.under,
					bubble.width,
					bubble.height,
					area,
					GAP * scale,
				);
				// Whole pixels keep the words sharp, and a bubble standing still costs no style change.
				const px = Math.round(placed.x);
				const py = Math.round(placed.y);
				if (px === bubble.x && py === bubble.y) continue;
				if (Number.isNaN(bubble.x)) bubble.element.style.display = '';
				bubble.x = px;
				bubble.y = py;
				bubble.element.style.transform = `translate(${px}px, ${py}px) translate(-50%, -100%)`;
			}
		},
		setScale(next) {
			askedScale = next;
		},
		dispose() {
			layer.remove();
			bubbles.clear();
		},
	};
}
