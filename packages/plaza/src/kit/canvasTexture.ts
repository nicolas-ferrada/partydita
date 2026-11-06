// A texture drawn once on a canvas.
import * as THREE from 'three';

export type Draw = (g: CanvasRenderingContext2D, w: number, h: number) => void;

/** A texture of w×h pixels, drawn by `draw`, and repeated `repeat` times when given. */
export function canvasTexture(
	w: number,
	h: number,
	draw: Draw,
	repeat?: readonly [number, number],
): THREE.CanvasTexture {
	// A plain <canvas>, not an OffscreenCanvas, which iOS 16 supports only in part.
	const canvas = document.createElement('canvas');
	canvas.width = w;
	canvas.height = h;
	const g = canvas.getContext('2d');
	if (!g) throw new Error('The plaza could not draw a texture: no 2D canvas');
	draw(g, w, h);
	const texture = new THREE.CanvasTexture(canvas);
	texture.colorSpace = THREE.SRGBColorSpace;
	texture.anisotropy = 4;
	if (repeat) {
		texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
		texture.repeat.set(repeat[0], repeat[1]);
	}
	return texture;
}
