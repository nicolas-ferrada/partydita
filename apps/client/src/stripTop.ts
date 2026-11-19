// How much of the top of the strip along the top of a phone's screen the buttons over it cover: the
// way back, the sound and the eye stand where the room's chip and the gear stand over the plaza, in
// a row as tall, so the camera keeps the names over those seated at the table under it. A computer's
// column has its own room for them, and the camera there doesn't need telling.
import type { Layout } from '@partydita/ui';

/**
 * The CSS pixels at the top of the strip along the top that the buttons over it cover in `layout`,
 * where the row of the room's chip and the gear is `row` pixels tall from the screen's top.
 */
export function stripTop(layout: Layout, row: number): number {
	return layout === 'phone' ? Math.max(0, row) : 0;
}
