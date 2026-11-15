// Writes the theme on the page's root, for the layout the page is laid out for: every value as the
// custom property the page reads, through the root's style object, as Svelte's style: does, which
// Discord's policy allows where a <style> element isn't, and the layout as `data-layout`, for what
// is laid out differently on a computer; and how big the interface draws, as `--ui-scale`, which the
// page zooms by. Once before the first screen mounts, and again when either changes, so that a
// phone's and a computer's values switch with it.
import { themeProperties, type Layout } from './theme';

export function applyTheme(root: HTMLElement, layout: Layout, scale = 1): void {
	for (const [name, value] of Object.entries(themeProperties(layout))) {
		root.style.setProperty(name, value);
	}
	root.style.setProperty('--ui-scale', String(scale));
	root.dataset.layout = layout;
}
