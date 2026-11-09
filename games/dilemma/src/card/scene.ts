// Dilemma's scene on its tile: a signpost on a hill, A one way and B the other.
import { inked, letters, PROP, sparkle } from '@partydita/game-kit/card';
import { PALETTE } from '@partydita/game-kit/palette';

const signpost =
	`<rect x="56" y="26" width="8" height="86" rx="3" fill="${PROP.wood}" ${inked()}/>` +
	`<g transform="rotate(-6 60 47)"><path d="M63,36 L25,36 L13,47 L25,58 L63,58 Z" fill="${PALETTE.pink}" ${inked()}/>${letters(37, 53.5, 17, 'A')}</g>` +
	`<g transform="rotate(5 60 73)"><path d="M57,62 L95,62 L107,73 L95,84 L57,84 Z" fill="${PALETTE.yellow}" ${inked()}/>${letters(83, 79.5, 17, 'B')}</g>` +
	`<circle cx="60" cy="26" r="5.5" fill="${PROP.wood}" ${inked(3)}/>`;

const hill = `<path d="M-4,124 L-4,106 Q60,90 124,106 L124,124 Z" fill="${PALETTE.mint}" ${inked()}/>`;

export const scene = sparkle(100, 18, 0.9) + sparkle(20, 84, 0.7) + signpost + hill;
