// Garabato en cadena's scene on its tile: a sheet with a doodled sun on it, and the pencil that drew
// it, a speech bubble guessing at it beside.
import { inked, PROP, sparkle } from '@partydita/game-kit/card';
import { PALETTE } from '@partydita/game-kit/palette';

const sheet =
	`<g transform="rotate(-8 52 62)"><rect x="16" y="28" width="72" height="68" rx="6" fill="#fff" ${inked()}/>` +
	`<circle cx="50" cy="60" r="13" fill="${PALETTE.yellow}" ${inked(3)}/>` +
	`<path d="M50 38 V42 M50 78 V82 M28 60 H32 M68 60 H72 M35 45 L38 48 M62 72 L65 75 M65 45 L62 48 M38 72 L35 75" fill="none" ${inked(3)}/></g>`;

const pencil =
	`<g transform="rotate(38 92 84)"><rect x="86" y="50" width="13" height="44" rx="2" fill="${PALETTE.orange}" ${inked()}/>` +
	`<path d="M86 94 L92.5 108 L99 94 Z" fill="${PROP.wood}" ${inked(3)}/>` +
	`<rect x="86" y="44" width="13" height="8" rx="2" fill="${PALETTE.pink}" ${inked(3)}/></g>`;

const bubble =
	`<path d="M78 14 H108 a6 6 0 0 1 6 6 V34 a6 6 0 0 1 -6 6 H94 L86 47 L87 40 H78 a6 6 0 0 1 -6 -6 V20 a6 6 0 0 1 6 -6 Z" fill="#fff" ${inked(3)}/>` +
	`<circle cx="84" cy="27" r="3" fill="${PROP.ink}"/><circle cx="93" cy="27" r="3" fill="${PROP.ink}"/><circle cx="102" cy="27" r="3" fill="${PROP.ink}"/>`;

export const scene = sparkle(14, 16, 1) + sparkle(108, 108, 0.8) + sheet + pencil + bubble;
