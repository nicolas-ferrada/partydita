// A drawing as it goes to the room and comes from it: the draw kit's bytes in standard base64, and
// whether a drawing still fits in what the room takes.
import type { Drawing } from '@partydita/game-kit/draw/drawing';
import { decodeDrawing, encodeDrawing } from '@partydita/game-kit/draw/encode';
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

/** Whether `drawing` is within what the room takes. */
export function fits(drawing: Drawing): boolean {
	return encodeDrawing(drawing).length <= DOODLE_DRAWING_MAX_BYTES;
}
