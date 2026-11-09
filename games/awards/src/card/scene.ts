// The night's awards' scene on their tile: a trophy with a star, on a little plinth, under confetti.
import { inked, PROP, sparkle } from '@partydita/game-kit/card';
import { PALETTE } from '@partydita/game-kit/palette';

const { bottom, ink, mint, orange, pink, sky, yellow } = PALETTE;

// A star's five points, 18 units across, around its center.
const STAR = 'M0,-9 L2.6,-3 L9,-2.8 L4,1.4 L5.6,8 L0,4.4 L-5.6,8 L-4,1.4 L-9,-2.8 L-2.6,-3 Z';

const confetti = (
	[
		[18, 26, pink, 20],
		[100, 18, mint, -25],
		[14, 70, sky, 40],
		[104, 64, orange, -10],
		[24, 102, yellow, 30],
		[98, 100, pink, -35],
	] as const
)
	.map(
		([x, y, color, angle]) =>
			`<rect x="${x - 4}" y="${y - 2}" width="8" height="4.5" rx="1.5" fill="${color}" transform="rotate(${angle} ${x} ${y})"/>`,
	)
	.join('');

// A handle, inked under and gold over.
const handle = (d: string): string =>
	`<path d="${d}" fill="none" stroke="${ink}" stroke-width="7" stroke-linecap="round"/>` +
	`<path d="${d}" fill="none" stroke="${yellow}" stroke-width="2.5" stroke-linecap="round"/>`;

const trophy =
	handle('M40,32 Q22,30 25,46 Q28,58 44,58') +
	handle('M80,32 Q98,30 95,46 Q92,58 76,58') +
	`<path d="M37,22 L83,22 L81,50 Q79,72 60,74 Q41,72 39,50 Z" fill="${yellow}" ${inked()}/>` +
	`<path d="M45,28 L47,50 Q48,62 56,66" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity=".6"/>` +
	`<path transform="translate(61,45) scale(1.25)" d="${STAR}" fill="#fff" ${inked(2)}/>` +
	`<rect x="55" y="73" width="10" height="13" fill="${yellow}" ${inked(3)}/>` +
	`<rect x="42" y="85" width="36" height="10" rx="3" fill="${PROP.wood}" ${inked(3)}/>` +
	`<rect x="35" y="94" width="50" height="14" rx="3" fill="${bottom}" ${inked(3)}/>` +
	`<rect x="50" y="98" width="20" height="6" rx="1.5" fill="${yellow}" opacity=".85"/>`;

export const scene = confetti + sparkle(104, 40, 0.8) + sparkle(16, 46, 0.7) + trophy;
