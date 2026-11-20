// Writes the theme on the page's root, for the layout the page is laid out for: every value as the
// custom property the page reads, through the root's style object, as Svelte's style: does, which
// Discord's policy allows where a <style> element isn't, and the layout as `data-layout`, for what
// is laid out differently on a computer. Once before the first screen mounts, and again when the
// layout changes, so that a phone's and a computer's values switch with it. And how big the
// interface draws, as `--ui-scale`, which the page zooms by: alone, as it follows the page's size.
import { themeProperties, type Layout } from './theme';

export function applyTheme(root: HTMLElement, layout: Layout): void {
	for (const [name, value] of Object.entries(themeProperties(layout))) {
		root.style.setProperty(name, value);
	}
	root.dataset.layout = layout;
}

/** Writes how many of the screen's CSS pixels each of the interface's takes on the root. */
export function applyScale(root: HTMLElement, scale: number): void {
	root.style.setProperty('--ui-scale', String(scale));
}
