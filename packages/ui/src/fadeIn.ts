// What a wait waited for, as it shows in the place its shape held, fades in as long as what comes
// after a wait does, and shows at once with less motion. By its opacity alone, with no rise as the
// wait's own pieces come: a transform would hold what's fixed to the screen inside it, as a game's
// layers, which would then move with it and jump back as it ends.
import { MOTION } from './theme';

/** The element as fading it in needs it: what the browser's elements are. */
export type Fading = Pick<Element, 'animate' | 'ownerDocument'>;

/** Fades `element` in from nothing, unless the player asks for less motion. */
export function fadeIn(element: Fading): void {
	const view = element.ownerDocument.defaultView;
	if (!view || view.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
	element.animate([{ opacity: 0 }, { opacity: 1 }], { duration: MOTION.fade, easing: 'ease-out' });
}
