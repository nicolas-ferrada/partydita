// The Zapping's scene on its tile: a wheel of six colors on its wooden stand, spinning, a pointer
// over it and sparkles around.
import { inked, PROP, sparkle } from '@partydita/game-kit/card';
import { PALETTE } from '@partydita/game-kit/palette';

const { ink, pink, yellow, mint, sky, orange, coral } = PALETTE;

/** The wheel's middle and its radius, in the scene's units. */
const CX = 60;
const CY = 66;
const R = 36;

/** Where each slice starts on the rim, from the top, clockwise, a sixth of a turn apart. */
const RIM = [
	[60, 30],
	[91.2, 48],
	[91.2, 84],
	[60, 102],
	[28.8, 84],
	[28.8, 48],
] as const;

const COLORS = [pink, yellow, mint, sky, orange, coral] as const;

const stand = `<path d="M47,114 L73,114 L67,96 L53,96 Z" fill="${PROP.wood}" ${inked()}/>`;

const slices = RIM.map(([x, y], i) => {
	const [toX, toY] = RIM[(i + 1) % RIM.length] ?? RIM[0];
	return `<path d="M${CX},${CY} L${x},${y} A${R},${R} 0 0,1 ${toX},${toY} Z" fill="${COLORS[i]}" ${inked(2.5)}/>`;
}).join('');

const rim = `<circle cx="${CX}" cy="${CY}" r="${R}" fill="none" ${inked(4)}/>`;

const hub =
	`<circle cx="${CX}" cy="${CY}" r="7" fill="${ink}"/>` +
	`<circle cx="${CX - 2}" cy="${CY - 2}" r="2.2" fill="#fff"/>`;

const pointer = `<path d="M${CX - 9},${CY - R - 15} L${CX + 9},${CY - R - 15} L${CX},${CY - R + 5} Z" fill="${PROP.cream}" ${inked(3)}/>`;

// Two arcs on either side, as the wheel turns.
const turning =
	'<path d="M15,60 A46,46 0 0,1 29,31" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity=".9"/>' +
	'<path d="M105,60 A46,46 0 0,0 91,31" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity=".9"/>';

export const scene =
	sparkle(18, 20, 1.1) +
	sparkle(102, 18, 0.8) +
	sparkle(104, 96, 0.9) +
	turning +
	stand +
	slices +
	rim +
	hub +
	pointer;
