// What the page is laid out for, which the theme's sizes follow: a computer where a game goes
// centered over the plaza (centered.ts), and a phone anywhere else. Told at once, before the first
// screen mounts, and again only as it changes, not on every resize.
import type { Layout } from '@partydita/ui';
import type { Centered } from './centered';

/** Calls `apply` with the page's layout, now and whenever it changes. */
export function followPageLayout(centering: Centered, apply: (layout: Layout) => void): void {
	let current: Layout | undefined;
	centering.subscribe(({ centered }) => {
		const layout: Layout = centered ? 'computer' : 'phone';
		if (layout === current) return;
		current = layout;
		apply(layout);
	});
}
