import { describe, expect, it } from 'vitest';
import { fadeIn, type Fading } from './fadeIn';
import { MOTION } from './theme';

/** An element on a page whose player asks for less motion or not, and the animations it played. */
function element(lessMotion: boolean): { element: Fading; played: unknown[][] } {
	const played: unknown[][] = [];
	const view = {
		matchMedia: (query: string) => ({
			matches: lessMotion && query === '(prefers-reduced-motion: reduce)',
		}),
	};
	const fake = {
		ownerDocument: { defaultView: view },
		animate: (...args: unknown[]) => {
			played.push(args);
			return {};
		},
	};
	return { element: fake as unknown as Fading, played };
}

describe('fadeIn', () => {
	it('fades the element in from nothing by its opacity alone, as long as what comes after a wait', () => {
		const { element: shown, played } = element(false);
		fadeIn(shown);
		expect(played).toEqual([
			[[{ opacity: 0 }, { opacity: 1 }], { duration: MOTION.fade, easing: 'ease-out' }],
		]);
	});

	it('plays nothing with less motion, so that it shows at once', () => {
		const { element: shown, played } = element(true);
		fadeIn(shown);
		expect(played).toEqual([]);
	});
});
