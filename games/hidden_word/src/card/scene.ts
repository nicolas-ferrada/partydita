// Hidden Word's scene on its tile: the balloon, over the word's tiles, one letter found.
import { inked, letters, sparkle } from '@partydita/game-kit/card';
import { PALETTE } from '@partydita/game-kit/palette';

const { ink, yellow } = PALETTE;

const balloon =
	`<path d="M60,77 Q54,83 60,89 Q66,95 60,101" fill="none" stroke="${ink}" stroke-width="2.5" stroke-linecap="round"/>` +
	`<path d="M54.5,78 L65.5,78 L60,70 Z" fill="${yellow}" ${inked(3)}/>` +
	`<ellipse cx="60" cy="41" rx="27" ry="31" fill="${yellow}" ${inked()}/>` +
	`<ellipse cx="49" cy="30" rx="5" ry="9.5" fill="#fff" opacity=".75" transform="rotate(22 49 30)"/>`;

// The word's four tiles, the second one found.
const word = [13, 35, 65, 87]
	.map(
		(x, i) =>
			`<rect x="${x}" y="98" width="20" height="19" rx="4" fill="#fff" ${inked(3)}/>` +
			(i === 1
				? letters(x + 10, 113, 14, 'A')
				: `<path d="M${x + 5},112.5 L${x + 15},112.5" stroke="${ink}" stroke-width="2.5" stroke-linecap="round"/>`),
	)
	.join('');

export const scene = sparkle(98, 20, 1) + sparkle(20, 22, 0.7) + balloon + word;
