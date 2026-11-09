// Trivia's scene on its tile: a question, a stopwatch and a bolt.
import { inked, letters, sparkle } from '@partydita/game-kit/card';
import { PALETTE } from '@partydita/game-kit/palette';

const { ink, pink, yellow } = PALETTE;

const bubble =
	`<rect x="12" y="14" width="78" height="64" rx="21" fill="#fff" ${inked()}/><path d="M29,73 L22,98 L50,77" fill="#fff" ${inked()}/>` +
	letters(51, 66, 52, '?', pink, `stroke="${ink}" stroke-width="3" paint-order="stroke"`);

const stopwatch =
	`<rect x="85" y="68" width="10" height="7" rx="2" fill="${ink}"/><circle cx="90" cy="95" r="18" fill="${yellow}" ${inked()}/>` +
	`<path d="M90,95 L90,83 M90,95 L98,99" stroke="${ink}" stroke-width="3.5" stroke-linecap="round"/>`;

const bolt = `<path d="M104,8 L92,31 L100,31 L93,50 L113,23 L104,23 L109,8 Z" fill="${yellow}" ${inked(3)}/>`;

export const scene = sparkle(16, 96, 0.8) + bubble + stopwatch + bolt;
