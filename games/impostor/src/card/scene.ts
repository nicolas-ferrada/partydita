// The Impostor's scene on its tile: one in a mask among two others, its eyes sideways, with a
// question over it, on the floor's shade.
import { inked, letters } from '@partydita/game-kit/card';
import { PALETTE } from '@partydita/game-kit/palette';

const { ink, lilac, sky, yellow } = PALETTE;

const capsule = (x: number, y: number, width: number, height: number, fill: string): string =>
	`<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="${width / 2}" fill="${fill}" ${inked()}/>`;

const eyes = (left: number, right: number, y: number): string =>
	`<circle cx="${left}" cy="${y}" r="2.4" fill="${ink}"/><circle cx="${right}" cy="${y}" r="2.4" fill="${ink}"/>`;

const smile = (x: number, y: number, width: number): string =>
	`<path d="M${x - width / 2},${y} Q${x},${y + 4} ${x + width / 2},${y}" fill="none" stroke="${ink}" stroke-width="2.5" stroke-linecap="round"/>`;

const floor = `<rect y="109" width="120" height="11" fill="${ink}" opacity=".2"/>`;

const others =
	capsule(10, 52, 28, 60, sky) +
	eyes(20, 28, 66) +
	smile(24, 73, 9) +
	capsule(82, 52, 28, 60, yellow) +
	eyes(92, 100, 66) +
	smile(96, 73, 9);

const masked =
	capsule(43, 40, 34, 72, lilac) +
	`<path d="M41,54 Q60,48 79,54 L79,66 Q60,60 41,66 Z" fill="${ink}" ${inked(2)}/>` +
	`<ellipse cx="53" cy="58.5" rx="4.2" ry="3" fill="#fff"/><ellipse cx="67" cy="58.5" rx="4.2" ry="3" fill="#fff"/>` +
	`<circle cx="51.4" cy="58.8" r="1.8" fill="${ink}"/><circle cx="65.4" cy="58.8" r="1.8" fill="${ink}"/>` +
	`<path d="M54,78 Q60,80 66,75" fill="none" stroke="${ink}" stroke-width="2.5" stroke-linecap="round"/>` +
	`<circle cx="60" cy="18" r="11.5" fill="#fff" ${inked(3)}/><path d="M55,27 L60,36 L65,27" fill="#fff" ${inked(3)}/>` +
	letters(60, 24.5, 17, '?');

export const scene = floor + others + masked;
