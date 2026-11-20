// An image as a list of what to draw, and the painter that draws it on a canvas: shapes, words,
// icons and pictures, each where a layout put it, in the layout's units, which the drawing scales to
// its pixels. A layout decides where everything goes, and the painter only draws it, so that each
// can be tested apart, and the layout without a canvas.

/** A color, or a top-to-bottom gradient between two. */
export type Fill = string | { readonly top: string; readonly bottom: string };

/** One thing to draw, in the layout's units. */
export type Op =
	/** The whole image, in a fill. */
	| { readonly kind: 'background'; readonly fill: Fill }
	/** A soft round light, from `inner` at its middle to `outer` at its `radius`. */
	| {
			readonly kind: 'glow';
			readonly x: number;
			readonly y: number;
			readonly radius: number;
			readonly inner: string;
			readonly outer: string;
	  }
	/**
	 * A rectangle from its top left, rounded, maybe outlined, maybe turned by `angle` degrees about
	 * its middle.
	 */
	| {
			readonly kind: 'rect';
			readonly x: number;
			readonly y: number;
			readonly width: number;
			readonly height: number;
			readonly radius: number;
			readonly fill: string;
			readonly stroke?: { readonly color: string; readonly width: number };
			readonly angle?: number;
	  }
	/** A disc, by its middle. */
	| {
			readonly kind: 'circle';
			readonly x: number;
			readonly y: number;
			readonly radius: number;
			readonly fill: string;
	  }
	/** One line of words, `y` its middle, `x` its left, its middle or its right as `align` says. */
	| {
			readonly kind: 'text';
			readonly text: string;
			readonly x: number;
			readonly y: number;
			readonly size: number;
			readonly weight: number;
			readonly color: string;
			readonly align: 'left' | 'center' | 'right';
	  }
	/**
	 * An icon's paths, drawn in a square of `size` from its top left: filled, or stroked with round
	 * ends at `stroke` units of its own square.
	 */
	| {
			readonly kind: 'icon';
			readonly paths: readonly string[];
			/** Its own square: its left, top, width and height. */
			readonly box: readonly [number, number, number, number];
			readonly x: number;
			readonly y: number;
			readonly size: number;
			readonly color: string;
			readonly stroke?: number;
	  }
	/** A picture, filling its box as a cover does, cut round where `round` says. */
	| {
			readonly kind: 'picture';
			readonly picture: Picture;
			readonly x: number;
			readonly y: number;
			readonly width: number;
			readonly height: number;
			readonly round: boolean;
	  }
	/** What `ops` draw, moved to `x`, `y` and scaled by `scale`. */
	| {
			readonly kind: 'group';
			readonly x: number;
			readonly y: number;
			readonly scale: number;
			readonly ops: readonly Op[];
	  };

/** A picture to draw, loaded, and its own size. */
export interface Picture {
	readonly source: CanvasImageSource;
	readonly width: number;
	readonly height: number;
}

/**
 * An image to draw: its size in the layout's units, how many pixels each unit is, and what's in it.
 */
export interface Drawing {
	readonly width: number;
	readonly height: number;
	readonly scale: number;
	readonly ops: readonly Op[];
}

/** What the painter uses of a canvas's 2D context, so that tests can stand in for it. */
export type Pen = Pick<
	CanvasRenderingContext2D,
	| 'save'
	| 'restore'
	| 'translate'
	| 'scale'
	| 'rotate'
	| 'beginPath'
	| 'moveTo'
	| 'arcTo'
	| 'arc'
	| 'closePath'
	| 'rect'
	| 'fill'
	| 'stroke'
	| 'clip'
	| 'fillRect'
	| 'fillText'
	| 'measureText'
	| 'drawImage'
	| 'createLinearGradient'
	| 'createRadialGradient'
	| 'fillStyle'
	| 'strokeStyle'
	| 'lineWidth'
	| 'lineCap'
	| 'lineJoin'
	| 'font'
	| 'textAlign'
	| 'textBaseline'
>;

/** The app's type, Roboto, at `weight` and `size`, and the system's for a letter it lacks. */
export const fontOf = (weight: number, size: number): string =>
	`${weight} ${size}px Roboto, system-ui, -apple-system, 'Segoe UI', sans-serif`;

/** Draws `drawing` with `pen`, on a canvas its pixels' size: `path` makes a path of SVG data. */
export function paint(pen: Pen, drawing: Drawing, path: (d: string) => Path2D): void {
	pen.save();
	pen.scale(drawing.scale, drawing.scale);
	for (const op of drawing.ops) draw(pen, op, drawing, path);
	pen.restore();
}

function draw(
	pen: Pen,
	op: Op,
	size: Pick<Drawing, 'width' | 'height'>,
	path: (d: string) => Path2D,
) {
	switch (op.kind) {
		case 'background': {
			pen.fillStyle = fillOf(pen, op.fill, size.height);
			pen.fillRect(0, 0, size.width, size.height);
			return;
		}
		case 'glow': {
			const light = pen.createRadialGradient(op.x, op.y, 0, op.x, op.y, op.radius);
			light.addColorStop(0, op.inner);
			light.addColorStop(1, op.outer);
			pen.fillStyle = light;
			pen.fillRect(0, 0, size.width, size.height);
			return;
		}
		case 'rect': {
			pen.save();
			pen.translate(op.x + op.width / 2, op.y + op.height / 2);
			if (op.angle) pen.rotate((op.angle * Math.PI) / 180);
			rounded(pen, -op.width / 2, -op.height / 2, op.width, op.height, op.radius);
			pen.fillStyle = op.fill;
			pen.fill();
			if (op.stroke) {
				pen.strokeStyle = op.stroke.color;
				pen.lineWidth = op.stroke.width;
				pen.stroke();
			}
			pen.restore();
			return;
		}
		case 'circle': {
			pen.beginPath();
			pen.arc(op.x, op.y, op.radius, 0, Math.PI * 2);
			pen.fillStyle = op.fill;
			pen.fill();
			return;
		}
		case 'text': {
			pen.font = fontOf(op.weight, op.size);
			pen.fillStyle = op.color;
			pen.textAlign = op.align;
			pen.textBaseline = 'middle';
			pen.fillText(op.text, op.x, op.y);
			return;
		}
		case 'icon': {
			const [left, top, width, height] = op.box;
			pen.save();
			pen.translate(op.x, op.y);
			pen.scale(op.size / width, op.size / height);
			pen.translate(-left, -top);
			for (const d of op.paths) {
				const shape = path(d);
				if (op.stroke === undefined) {
					pen.fillStyle = op.color;
					pen.fill(shape);
				} else {
					pen.strokeStyle = op.color;
					pen.lineWidth = op.stroke;
					pen.lineCap = 'round';
					pen.lineJoin = 'round';
					pen.stroke(shape);
				}
			}
			pen.restore();
			return;
		}
		case 'picture': {
			pen.save();
			if (op.round) {
				pen.beginPath();
				pen.arc(
					op.x + op.width / 2,
					op.y + op.height / 2,
					Math.min(op.width, op.height) / 2,
					0,
					Math.PI * 2,
				);
				pen.clip();
			}
			const [sx, sy, sw, sh] = coverOf(op.picture, op.width / op.height);
			pen.drawImage(op.picture.source, sx, sy, sw, sh, op.x, op.y, op.width, op.height);
			pen.restore();
			return;
		}
		case 'group': {
			pen.save();
			pen.translate(op.x, op.y);
			pen.scale(op.scale, op.scale);
			for (const inner of op.ops) draw(pen, inner, size, path);
			pen.restore();
			return;
		}
	}
}

function fillOf(pen: Pen, fill: Fill, height: number): string | CanvasGradient {
	if (typeof fill === 'string') return fill;
	const gradient = pen.createLinearGradient(0, 0, 0, height);
	gradient.addColorStop(0, fill.top);
	gradient.addColorStop(1, fill.bottom);
	return gradient;
}

/** A rounded rectangle's path, its corners no rounder than half its shorter side. */
function rounded(pen: Pen, x: number, y: number, width: number, height: number, radius: number) {
	const r = Math.max(0, Math.min(radius, width / 2, height / 2));
	pen.beginPath();
	pen.moveTo(x + r, y);
	pen.arcTo(x + width, y, x + width, y + height, r);
	pen.arcTo(x + width, y + height, x, y + height, r);
	pen.arcTo(x, y + height, x, y, r);
	pen.arcTo(x, y, x + width, y, r);
	pen.closePath();
}

/**
 * The part of `picture` a box of `ratio` (its width over its height) shows as a cover does: all of
 * its shorter side, the middle of the longer.
 */
export function coverOf(
	picture: Pick<Picture, 'width' | 'height'>,
	ratio: number,
): readonly [number, number, number, number] {
	const { width, height } = picture;
	if (width <= 0 || height <= 0) return [0, 0, width, height];
	if (width / height > ratio) {
		const cut = height * ratio;
		return [(width - cut) / 2, 0, cut, height];
	}
	const cut = width / ratio;
	return [0, (height - cut) / 2, width, cut];
}
