// A drawing as it goes to the room and comes from it: the draw kit's bytes in standard base64, and
// whether a drawing still fits in what the room takes.
import { type Drawing, isFill } from '@partydita/game-kit/draw/drawing';
import { decodeDrawing, encodeDrawing, MOST_FILLS } from '@partydita/game-kit/draw/encode';
import { DOODLE_DRAWING_MAX_BYTES } from '@partydita/protocol';

// How many bytes go into one call of `String.fromCharCode`, well under any engine's argument limit.
const CHUNK = 0x2000;

/** `drawing` as the room takes it. */
export function toWire(drawing: Drawing): string {
	const bytes = encodeDrawing(drawing);
	let binary = '';
	for (let at = 0; at < bytes.length; at += CHUNK) {
		binary += String.fromCharCode(...bytes.subarray(at, at + CHUNK));
	}
	return btoa(binary);
}

/** The drawing the room sent, or undefined for one this app can't read. */
export function fromWire(text: string): Drawing | undefined {
	let binary: string;
	try {
		binary = atob(text);
	} catch {
		return undefined;
	}
	const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
	return decodeDrawing(bytes);
}

/** Why `drawing` is past what the room takes: too many fills, or too many bytes. */
export type Overflow = 'fills' | 'size';

/** What `drawing` is past of what the room takes, or null where it's within it. */
export function overflowOf(drawing: Drawing): Overflow | null {
	if (drawing.filter(isFill).length > MOST_FILLS) return 'fills';
	return encodeDrawing(drawing).length > DOODLE_DRAWING_MAX_BYTES ? 'size' : null;
}
