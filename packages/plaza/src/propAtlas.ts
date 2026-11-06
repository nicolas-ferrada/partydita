// One atlas for the static props' drawings, so they share a material with the plain colors.
import * as THREE from 'three';

export interface AtlasRect {
	readonly x: number;
	readonly y: number;
	readonly w: number;
	readonly h: number;
}

export interface PropAtlas {
	readonly texture: THREE.CanvasTexture;
	/** Where each packed drawing landed, in the atlas's pixels. */
	readonly rects: ReadonlyMap<THREE.Texture, AtlasRect>;
	readonly width: number;
	readonly height: number;
	/** The UV of a white block, for the plain colors. */
	readonly white: readonly [number, number];
}

/** A drawing that can go into the atlas: a canvas drawn once, clamped and not repeated. */
export function packable(material: THREE.Material): THREE.Texture | null {
	if (!(material instanceof THREE.MeshToonMaterial)) return null;
	const map = material.map;
	if (!map || material.transparent || material.side !== THREE.FrontSide || material.alphaTest > 0) {
		return null;
	}
	if (!(map.image instanceof HTMLCanvasElement)) return null;
	if (map.wrapS !== THREE.ClampToEdgeWrapping || map.wrapT !== THREE.ClampToEdgeWrapping)
		return null;
	if (map.repeat.x !== 1 || map.repeat.y !== 1 || map.offset.x !== 0 || map.offset.y !== 0)
		return null;
	return map;
}

const GUTTER = 8;
const WHITE = 16;

interface Item {
	readonly texture: THREE.Texture | null;
	readonly w: number;
	readonly h: number;
}

/**
 * Packs the drawings into one canvas, with a white block for the plain colors, and 8 pixels of
 * repeated edge around each so the smaller mip levels don't bleed. The small drawings (up to 256
 * pixels: tiles, cards, the star, the envelope) go in at half size: they never show larger than
 * ~60 pixels, so their full size only ever fed the smaller mip levels.
 */
export function packAtlas(textures: readonly THREE.Texture[]): PropAtlas {
	const canvasOf = (t: THREE.Texture): HTMLCanvasElement => t.image as HTMLCanvasElement;
	const scaleOf = (t: THREE.Texture): number =>
		Math.max(canvasOf(t).width, canvasOf(t).height) <= 256 ? 0.5 : 1;
	const items: Item[] = textures.map((texture) => ({
		texture,
		w: Math.round(canvasOf(texture).width * scaleOf(texture)),
		h: Math.round(canvasOf(texture).height * scaleOf(texture)),
	}));
	items.push({ texture: null, w: WHITE, h: WHITE });
	items.sort((a, b) => (b.w >= 1024 ? 1 : 0) - (a.w >= 1024 ? 1 : 0) || b.h - a.h || b.w - a.w);
	const width = Math.max(1024, ...items.map((item) => item.w)) + 2 * GUTTER;
	const placed: (Item & { x: number; y: number })[] = [];
	let x = 0;
	let y = 0;
	let rowHeight = 0;
	for (const item of items) {
		if (x + item.w + 2 * GUTTER > width) {
			x = 0;
			y += rowHeight;
			rowHeight = 0;
		}
		placed.push({ ...item, x: x + GUTTER, y: y + GUTTER });
		x += item.w + 2 * GUTTER;
		rowHeight = Math.max(rowHeight, item.h + 2 * GUTTER);
	}
	const height = y + rowHeight;
	const canvas = document.createElement('canvas');
	canvas.width = width;
	canvas.height = height;
	const g = canvas.getContext('2d');
	if (!g) throw new Error('The plaza could not pack its atlas: no 2D canvas');
	g.imageSmoothingQuality = 'high';
	const rects = new Map<THREE.Texture, AtlasRect>();
	let white: readonly [number, number] = [0, 0];
	for (const p of placed) {
		if (!p.texture) {
			g.fillStyle = '#ffffff';
			g.fillRect(p.x - GUTTER, p.y - GUTTER, p.w + 2 * GUTTER, p.h + 2 * GUTTER);
			white = [(p.x + p.w / 2) / width, 1 - (p.y + p.h / 2) / height];
			continue;
		}
		const { w, h } = p;
		// The drawing at its packed size, smoothed when halved, then its edges stretched into the
		// gutter, unsmoothed.
		g.imageSmoothingEnabled = true;
		g.drawImage(canvasOf(p.texture), p.x, p.y, w, h);
		g.imageSmoothingEnabled = false;
		const copy = document.createElement('canvas');
		copy.width = w;
		copy.height = h;
		copy.getContext('2d')?.drawImage(canvas, p.x, p.y, w, h, 0, 0, w, h);
		g.drawImage(copy, 0, 0, 1, h, p.x - GUTTER, p.y, GUTTER, h);
		g.drawImage(copy, w - 1, 0, 1, h, p.x + w, p.y, GUTTER, h);
		g.drawImage(copy, 0, 0, w, 1, p.x, p.y - GUTTER, w, GUTTER);
		g.drawImage(copy, 0, h - 1, w, 1, p.x, p.y + h, w, GUTTER);
		g.drawImage(copy, 0, 0, 1, 1, p.x - GUTTER, p.y - GUTTER, GUTTER, GUTTER);
		g.drawImage(copy, w - 1, 0, 1, 1, p.x + w, p.y - GUTTER, GUTTER, GUTTER);
		g.drawImage(copy, 0, h - 1, 1, 1, p.x - GUTTER, p.y + h, GUTTER, GUTTER);
		g.drawImage(copy, w - 1, h - 1, 1, 1, p.x + w, p.y + h, GUTTER, GUTTER);
		rects.set(p.texture, { x: p.x, y: p.y, w, h });
	}
	const texture = new THREE.CanvasTexture(canvas);
	texture.colorSpace = THREE.SRGBColorSpace;
	texture.anisotropy = Math.max(4, ...textures.map((t) => t.anisotropy));
	texture.name = 'prop-atlas';
	return { texture, rects, width, height, white };
}
