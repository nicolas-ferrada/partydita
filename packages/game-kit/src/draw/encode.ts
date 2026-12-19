// A drawing in bytes, as small as it can be sent: each stroke's style in one byte, its time, its
// first point, and every other point as the step from the one before, in variable-length integers
// (one byte for a step under 64 units either way). A drawing read from bytes is checked whole, since
// it may come from someone else: anything off, and it isn't a drawing. A fill is a stroke of the
// thickness after the pen's, so that the format and its version stayed as they were when the bucket
// came: a drawing made before reads the same.
import { coordOf as c, type Drawing, FILL, INKS, SIDE, type Stroke } from './drawing';

/** The format's version, the first byte, for a later one to tell itself apart. */
const VERSION = 1;

/** A stroke's time is kept in steps of this many milliseconds. */
export const MS_STEP = 10;

// A drawing's most strokes and points, past any a person draws, so that reading bytes from
// someone else never builds something huge.
const MOST_STROKES = 4096;
const MOST_POINTS = 65_536;

/**
 * A drawing's most fills: few, since every screen that shows the drawing works each one out, and a
 * 90-second drawing seldom fills more than 15 areas.
 */
export const MOST_FILLS = 32;

// The style byte: the eraser in its top bit, then the thickness in two bits, `FILL` the last of
// them, and the ink in four.
const ERASER_BIT = 0x80;
const THICKNESS_SHIFT = 4;
const THICKNESS_MASK = 0x3;
const INK_MASK = 0xf;

function writeVarint(out: number[], value: number): void {
	let rest = value;
	while (rest >= 0x80) {
		out.push((rest & 0x7f) | 0x80);
		rest >>>= 7;
	}
	out.push(rest);
}

/** A whole number either way as one that isn't negative, small either way staying small. */
const zigzag = (n: number): number => (n < 0 ? -n * 2 - 1 : n * 2);
const unzigzag = (n: number): number => (n % 2 === 1 ? -(n + 1) / 2 : n / 2);

/** The drawing in bytes. */
export function encodeDrawing(drawing: Drawing): Uint8Array {
	const out: number[] = [VERSION];
	writeVarint(out, drawing.length);
	for (const stroke of drawing) {
		out.push((stroke.eraser ? ERASER_BIT : 0) | (stroke.thickness << THICKNESS_SHIFT) | stroke.ink);
		writeVarint(out, Math.round(stroke.ms / MS_STEP));
		const { points } = stroke;
		writeVarint(out, points.length / 2);
		writeVarint(out, c(points, 0));
		writeVarint(out, c(points, 1));
		for (let i = 2; i < points.length; i++)
			writeVarint(out, zigzag(c(points, i) - c(points, i - 2)));
	}
	return Uint8Array.from(out);
}

/** Where a reader of bytes stands, and whether it's run past their end. */
interface Reader {
	readonly bytes: Uint8Array;
	at: number;
}

function readVarint(reader: Reader): number | undefined {
	let value = 0;
	// Five bytes carry 35 bits, more than any count or step here.
	for (let shift = 0; shift < 35; shift += 7) {
		const byte = reader.bytes[reader.at++];
		if (byte === undefined) return undefined;
		value += (byte & 0x7f) * 2 ** shift;
		if (byte < 0x80) return value;
	}
	return undefined;
}

const onSquare = (n: number): boolean => n >= 0 && n <= SIDE;

function readStroke(reader: Reader, budget: { points: number; fills: number }): Stroke | undefined {
	const style = reader.bytes[reader.at++];
	if (style === undefined) return undefined;
	const ink = style & INK_MASK;
	const thickness = (style >> THICKNESS_SHIFT) & THICKNESS_MASK;
	const eraser = (style & ERASER_BIT) !== 0;
	if (ink >= INKS.length || thickness > FILL) return undefined;
	if ((style & ~(ERASER_BIT | (THICKNESS_MASK << THICKNESS_SHIFT) | INK_MASK)) !== 0)
		return undefined;
	// A fill is where one press landed, in an ink: never the eraser's.
	if (thickness === FILL && eraser) return undefined;
	const steps = readVarint(reader);
	const count = readVarint(reader);
	if (steps === undefined || count === undefined || count < 1 || count > budget.points) {
		return undefined;
	}
	if (thickness === FILL && (count !== 1 || budget.fills-- === 0)) return undefined;
	budget.points -= count;
	const x = readVarint(reader);
	const y = readVarint(reader);
	if (x === undefined || y === undefined || !onSquare(x) || !onSquare(y)) return undefined;
	const points = [x, y];
	for (let i = 2; i < count * 2; i++) {
		const step = readVarint(reader);
		if (step === undefined) return undefined;
		const value = c(points, i - 2) + unzigzag(step);
		if (!onSquare(value)) return undefined;
		points.push(value);
	}
	return { ink, thickness, eraser, points, ms: steps * MS_STEP };
}

/** The drawing in `bytes`, or undefined where they aren't one, whole and nothing more. */
export function decodeDrawing(bytes: Uint8Array): Drawing | undefined {
	const reader: Reader = { bytes, at: 0 };
	if (bytes[reader.at++] !== VERSION) return undefined;
	const strokes = readVarint(reader);
	if (strokes === undefined || strokes > MOST_STROKES) return undefined;
	const budget = { points: MOST_POINTS, fills: MOST_FILLS };
	const drawing: Stroke[] = [];
	for (let i = 0; i < strokes; i++) {
		const stroke = readStroke(reader, budget);
		if (!stroke) return undefined;
		drawing.push(stroke);
	}
	return reader.at === bytes.length ? drawing : undefined;
}
