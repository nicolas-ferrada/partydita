// ¡Cambio!'s scene on its tile: an old TV set on its feet, its antennas up, and on its screen a
// balloon blown up to its dotted outline.
import { inked, PROP, sparkle } from '@partydita/game-kit/card';
import { PALETTE } from '@partydita/game-kit/palette';

const antennas =
	`<path d="M60,34 L40,10 M60,34 L84,12" fill="none" ${inked(4)}/>` +
	`<circle cx="40" cy="10" r="4.5" fill="${PALETTE.yellow}" ${inked(3)}/>` +
	`<circle cx="84" cy="12" r="4.5" fill="${PALETTE.yellow}" ${inked(3)}/>`;

const feet = `<path d="M30,100 L24,112 M90,100 L96,112" fill="none" ${inked(4)}/>`;

const set =
	`<rect x="12" y="32" width="96" height="70" rx="14" fill="${PROP.cream}" ${inked()}/>` +
	`<rect x="20" y="40" width="64" height="54" rx="9" fill="${PALETTE.sky}" ${inked(3)}/>` +
	`<circle cx="96" cy="54" r="5" fill="${PALETTE.coral}" ${inked(3)}/>` +
	`<circle cx="96" cy="72" r="5" fill="${PALETTE.coral}" ${inked(3)}/>`;

const balloon =
	`<circle cx="52" cy="63" r="19" fill="none" stroke="#fff" stroke-width="2.5" stroke-dasharray="4 4"/>` +
	`<ellipse cx="52" cy="64" rx="14" ry="16" fill="${PALETTE.pink}" ${inked(3)}/>` +
	`<path d="M52,80 L49,85 L55,85 Z" fill="${PALETTE.pink}" ${inked(2.5)}/>` +
	`<path d="M52,85 Q48,89 52,92" fill="none" ${inked(2)}/>`;

export const scene = sparkle(106, 22, 0.8) + sparkle(16, 20, 0.6) + antennas + feet + set + balloon;
