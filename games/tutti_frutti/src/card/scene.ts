// Tutti Frutti's scene on its tile: the round's letter on its tile, cherries and a pencil.
import { inked, letters, PROP, sparkle } from '@partydita/game-kit/card';
import { PALETTE } from '@partydita/game-kit/palette';

const { ink, mint, pink, yellow } = PALETTE;

// The pencil's sharpened wood.
const SHAVED = '#F4C99B';

const letter =
	`<g transform="rotate(-8 50 52)"><rect x="20" y="22" width="60" height="60" rx="12" fill="${PROP.cream}" ${inked()}/>` +
	`<path d="M24,74 L76,74" stroke="${ink}" stroke-width="2" opacity=".18"/>${letters(50, 68, 44, 'B')}</g>`;

const cherries =
	`<path d="M29,96 Q33,82 46,73" fill="none" stroke="${ink}" stroke-width="3" stroke-linecap="round"/>` +
	`<path d="M47,99 Q45,86 46,73" fill="none" stroke="${ink}" stroke-width="3" stroke-linecap="round"/>` +
	`<path d="M46,73 Q56,63 67,70 Q56,77 46,73 Z" fill="${mint}" ${inked(2.5)}/>` +
	`<circle cx="29" cy="99" r="9.5" fill="${PROP.red}" ${inked(3)}/><circle cx="47" cy="102" r="9.5" fill="${PROP.red}" ${inked(3)}/>` +
	`<circle cx="26" cy="96" r="2.4" fill="#fff" opacity=".8"/><circle cx="44" cy="99" r="2.4" fill="#fff" opacity=".8"/>`;

const pencil =
	`<g transform="translate(86,116) rotate(-70)"><rect x="-10" y="-7" width="12" height="14" rx="3" fill="${pink}" ${inked(3)}/>` +
	`<rect x="0" y="-7" width="56" height="14" fill="${yellow}" ${inked(3)}/><path d="M56,-7 L72,0 L56,7 Z" fill="${SHAVED}" ${inked(3)}/>` +
	`<path d="M66.5,-2.4 L72,0 L66.5,2.4 Z" fill="${ink}"/></g>`;

export const scene = sparkle(100, 18, 0.9) + letter + cherries + pencil;
