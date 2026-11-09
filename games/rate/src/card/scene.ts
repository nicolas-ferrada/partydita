// Rate's scene on its tile: a judge's 10, and the 7 it comes down to.
import { inked, letters, PROP, sparkle } from '@partydita/game-kit/card';
import { PALETTE } from '@partydita/game-kit/palette';

const seven =
	`<g transform="rotate(16 96 92)"><rect x="92" y="90" width="8" height="28" rx="3" fill="${PROP.wood}" ${inked(3)}/>` +
	`<circle cx="96" cy="77" r="17" fill="${PALETTE.mint}" ${inked()}/>${letters(96, 84.5, 20, '7')}</g>`;

const ten =
	`<rect x="49" y="74" width="12" height="42" rx="4" fill="${PROP.wood}" ${inked()}/>` +
	`<circle cx="55" cy="47" r="31" fill="#fff" ${inked()}/>${letters(55, 58, 30, '10')}`;

export const scene = sparkle(18, 20, 1.1) + sparkle(100, 22, 0.8) + seven + ten;
