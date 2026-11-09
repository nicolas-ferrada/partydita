// 21's scene on its tile: an ace and a king, tilted apart, and two chips.
import { inked, letters, PROP, sparkle } from '@partydita/game-kit/card';
import { PALETTE } from '@partydita/game-kit/palette';

const { ink, pink, yellow } = PALETTE;

// A suit's shape, about 20 units across, around its center.
const SPADE =
	'M0,-10 C5,-4 11,0 7.5,5.5 C5,8.5 2,8 1,6 L3,11 L-3,11 L-1,6 C-2,8 -5,8.5 -7.5,5.5 C-11,0 -5,-4 0,-10 Z';
const HEART = 'M0,9 C-13,0 -10,-11 0,-4.5 C10,-11 13,0 0,9 Z';

/** A card from its top left, its rank in a corner and its suit `scale` times its size, `drop` down. */
const card = (
	x: number,
	y: number,
	rank: string,
	color: string,
	suit: string,
	scale: number,
	drop: number,
) =>
	`<rect x="${x}" y="${y}" width="44" height="62" rx="6" fill="#fff" ${inked()}/>` +
	letters(x + 9, y + 16, 14, rank, color) +
	`<path transform="translate(${x + 22},${y + drop}) scale(${scale})" d="${suit}" fill="${color}"/>`;

const cards =
	`<g transform="rotate(-12 44 66)">${card(22, 34, 'A', ink, SPADE, 1.35, 36)}</g>` +
	`<g transform="rotate(10 74 64)">${card(52, 32, 'K', PROP.red, HEART, 1.4, 34)}</g>`;

const chip = (x: number, y: number, fill: string) =>
	`<circle cx="${x}" cy="${y}" r="11" fill="${fill}" ${inked(3)}/>` +
	`<circle cx="${x}" cy="${y}" r="5.5" fill="none" stroke="${ink}" stroke-width="2" stroke-dasharray="3 2.5"/>`;

export const scene =
	sparkle(100, 16, 0.9) +
	sparkle(16, 20, 0.7) +
	cards +
	chip(20, 104, yellow) +
	chip(101, 106, pink);
