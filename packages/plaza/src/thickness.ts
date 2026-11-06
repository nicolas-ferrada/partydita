// How much to scale the ink lines for a canvas of a given height.
import { clamp } from '@partydita/core';

/**
 * The ink lines' scale for a canvas `height` CSS pixels tall. A line's width is relative to the
 * canvas height, so a short canvas, such as a strip, needs thicker lines to keep them visible.
 */
export function thickFor(height: number): number {
	return clamp(700 / height, 1, 4);
}
