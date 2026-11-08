// A character's portrait drawn flat, where 3D can't draw it: the account screen's flat drawing of
// the character, framed as the 3D portrait is, on the same dusk sky, as an SVG picture.
import { PORTRAIT_DUSK } from '@partydita/plaza/characters';
import type { Character } from '@partydita/protocol';
import { mount, unmount } from 'svelte';
import CharacterFlat from './CharacterFlat.svelte';

const SVG = 'http://www.w3.org/2000/svg';

/**
 * The part of the flat drawing the portrait shows, in the drawing's own units: the same part of
 * the character as the 3D portrait frames.
 */
const FRAME = { x: 4, y: 9, side: 112 } as const;

/** `character`'s portrait, drawn flat in `document`. */
export function flatPortrait(document: Document, character: Character): Blob {
	const holder = document.createElement('div');
	const drawing = mount(CharacterFlat, { target: holder, props: { character } });
	try {
		const svg = holder.querySelector('svg');
		if (!svg) throw new Error('The flat character drew nothing.');
		const { x, y, side } = FRAME;
		svg.setAttribute('viewBox', `${x} ${y} ${side} ${side}`);
		svg.setAttribute('width', String(side));
		svg.setAttribute('height', String(side));
		svg.removeAttribute('class');
		svg.removeAttribute('aria-hidden');

		const [top, bottom] = PORTRAIT_DUSK;
		const gradient = document.createElementNS(SVG, 'linearGradient');
		gradient.id = 'dusk';
		gradient.setAttribute('x2', '0');
		gradient.setAttribute('y2', '1');
		for (const [offset, color] of [
			['0', top],
			['1', bottom],
		] as const) {
			const stop = document.createElementNS(SVG, 'stop');
			stop.setAttribute('offset', offset);
			stop.setAttribute('stop-color', color);
			gradient.append(stop);
		}
		const defs = document.createElementNS(SVG, 'defs');
		defs.append(gradient);
		const sky = document.createElementNS(SVG, 'rect');
		for (const [name, value] of Object.entries({ x, y, width: side, height: side })) {
			sky.setAttribute(name, String(value));
		}
		sky.setAttribute('fill', 'url(#dusk)');
		sky.setAttribute('stroke', 'none');
		svg.prepend(defs, sky);

		return new Blob([new XMLSerializer().serializeToString(svg)], { type: 'image/svg+xml' });
	} finally {
		void unmount(drawing);
	}
}
