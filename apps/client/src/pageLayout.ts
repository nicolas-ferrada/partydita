// What the page is laid out for, which the theme's sizes follow: a computer where a game goes
// centered over the plaza (centered.ts), and a phone anywhere else. Told at once, before the first
// screen mounts, and again only as it changes, not on every resize.
import type { Layout } from '@partydita/ui';
import type { Centered, Layout as GameLayout } from './centered';

/** The page's layout, from where a game goes at a table. */
export function layoutOf({ centered }: Pick<GameLayout, 'centered'>): Layout {
	return centered ? 'computer' : 'phone';
}

/** Calls `apply` with the page's layout, now and whenever it changes. */
export function followPageLayout(centering: Centered, apply: (layout: Layout) => void): void {
	let current: Layout | undefined;
	centering.subscribe((where) => {
		const layout = layoutOf(where);
		if (layout === current) return;
		current = layout;
		apply(layout);
	});
}
