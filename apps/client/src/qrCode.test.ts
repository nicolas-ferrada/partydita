// A room's link as a QR code's squares: what goes into the encoder is the room's link at the site's
// public origin, exactly; and the squares are every dark module of its code, and only those, inside
// the light border cameras need.
import { UNAVAILABLE, translator } from '@partydita/core';
import { correction, generate as encode } from 'lean-qr/nano';
import { describe, expect, it, vi } from 'vitest';
import { QUIET_ZONE, qrSquares } from './qrCode';
import { roomInvites, roomLinker } from './roomLinks';

// The encoder itself, watched: each text it's given is recorded.
vi.mock('lean-qr/nano', async (original) => {
	const real = await original<typeof import('lean-qr/nano')>();
	return { ...real, generate: vi.fn(real.generate) };
});

/** The site's public origin, and Discord's proxy, where the page runs inside the Activity. */
const SITE = 'https://partydita.com';
const PROXY = 'https://123.discordsays.com';

/** The cells an SVG path of unit rectangles, `M x y h w v1 h-w z` each, paints dark. */
function painted(path: string): Set<string> {
	const cells = new Set<string>();
	for (const [, x, y, w] of path.matchAll(/M(\d+) (\d+)h(\d+)v1h-\3z/g)) {
		for (let i = 0; i < Number(w); i += 1) cells.add(`${Number(x) + i},${y}`);
	}
	return cells;
}

describe('qrSquares', () => {
	it('encodes the room’s link at the site’s public origin, the one the invite sends', () => {
		vi.mocked(encode).mockClear();
		const { linkTo } = roomInvites(UNAVAILABLE, roomLinker(SITE, PROXY), {
			locale: 'es',
			t: translator('es'),
		});
		qrSquares(linkTo('KMRT'));
		expect(vi.mocked(encode).mock.calls.map(([text]) => text)).toEqual([
			`${SITE}/?room=KMRT&lang=es&from=invite`,
		]);
	});

	it('paints every dark module of the code, and only those, inside a light border of 4', () => {
		const link = `${SITE}/?room=KMRT&lang=en`;
		const code = encode(link, { minCorrectionLevel: correction.M });
		const { size, path } = qrSquares(link);
		expect(QUIET_ZONE).toBe(4);
		expect(size).toBe(code.size + 2 * QUIET_ZONE);
		// The only rectangles drawn are each row's runs of one unit high.
		expect(path.replace(/M\d+ \d+h(\d+)v1h-\1z/g, '')).toBe('');
		const dark = painted(path);
		for (let y = 0; y < size; y += 1) {
			for (let x = 0; x < size; x += 1) {
				expect(dark.has(`${x},${y}`), `${x},${y}`).toBe(code.get(x - QUIET_ZONE, y - QUIET_ZONE));
			}
		}
	});

	it('fits a room’s link in a small code, at medium error correction', () => {
		const { linkTo } = roomInvites(UNAVAILABLE, roomLinker(SITE, PROXY), {
			locale: 'es',
			t: translator('es'),
		});
		const { size } = qrSquares(linkTo('KMRT'));
		// Version 4, 33 modules a side, and the border.
		expect(size).toBe(33 + 2 * QUIET_ZONE);
	});
});
