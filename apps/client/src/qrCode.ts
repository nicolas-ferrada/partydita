// A text as a QR code that a phone's camera reads, as squares for an SVG to draw. The encoder
// comes with it, in a chunk of its own that the entry never carries.
import { correction, generate } from 'lean-qr/nano';

/** The light border around the code, in modules, that the standard asks for and cameras need. */
export const QUIET_ZONE = 4;

/** A QR code, as an SVG draws it, dark on light. */
export interface QrSquares {
	/** Its side, in modules, its light border included. */
	readonly size: number;
	/** Its dark modules, one unit each, as an SVG path: each row's runs as one rectangle. */
	readonly path: string;
}

/**
 * `text` as a QR code, inside its light border. Medium error correction, which still fits a room's
 * link in a small code, so that a camera reads it off a screen through glare or from a few steps
 * away.
 */
export function qrSquares(text: string): QrSquares {
	const code = generate(text, { minCorrectionLevel: correction.M });
	const runs: string[] = [];
	for (let y = 0; y < code.size; y += 1) {
		let x = 0;
		while (x < code.size) {
			if (!code.get(x, y)) {
				x += 1;
				continue;
			}
			const start = x;
			while (x < code.size && code.get(x, y)) x += 1;
			const run = x - start;
			runs.push(`M${start + QUIET_ZONE} ${y + QUIET_ZONE}h${run}v1h-${run}z`);
		}
	}
	return { size: code.size + 2 * QUIET_ZONE, path: runs.join('') };
}
