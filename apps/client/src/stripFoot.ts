// How much of the foot of the strip along the top of a phone's screen the table's panel covers: its
// top, a panel's radius over the strip's foot, rounds its corners over the strip, and the plaza's
// camera keeps those seated at the table over it. A computer's column has the panel beside it, and
// nothing over its foot. Worked out from the theme's radius, which places the panel.
import type { Layout } from '@partydita/ui';
import { RADIUS } from '@partydita/ui/theme';

/** The CSS pixels at the foot of the strip along the top that the table's panel covers in `layout`. */
export function stripFoot(layout: Layout): number {
	return layout === 'phone' ? RADIUS.panel.phone : 0;
}
