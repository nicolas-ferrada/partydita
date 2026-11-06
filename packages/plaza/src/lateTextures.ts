// The textures the plaza fetches after its first frame: the facade atlas, the stage's logo and the
// Impostor's baked light. Each is a file of the plaza's own, fingerprinted and served with the app.
import * as THREE from 'three';
import type { World } from './world';

const FACADES = new URL('./assets/facades-half.webp', import.meta.url).href;
const LOGO = new URL('./assets/logo.svg', import.meta.url).href;
const IMPOSTOR_LIGHT = new URL('./assets/impostor-light.webp', import.meta.url).href;

function loadImage(url: string): Promise<HTMLImageElement> {
	// onload rather than decode(): older Safari rejects decode() for some SVGs.
	return new Promise((resolve, reject) => {
		const image = new Image();
		image.onload = () => resolve(image);
		image.onerror = () => reject(new Error(`The plaza could not load ${url}`));
		image.src = url;
	});
}

/** Sets a texture's image once it has loaded, unless the plaza is gone by then. */
function fill(texture: THREE.Texture, image: TexImageSource, alive: () => boolean): boolean {
	if (!alive()) return false;
	texture.image = image;
	texture.needsUpdate = true;
	return true;
}

/**
 * Fetches the three textures into the world, each as soon as it arrives. `alive` says whether the
 * plaza is still there. A texture that fails leaves its surface plain: the browser has already
 * reported the failed request.
 */
export function loadLateTextures(world: World, alive: () => boolean): Promise<void> {
	const facades = loadImage(FACADES).then((image) => {
		fill(world.facades, image, alive);
	});
	const logo = loadImage(LOGO).then((image) => {
		// Drawn on a canvas first: older Safari uploads an SVG image to WebGL badly.
		const canvas = document.createElement('canvas');
		canvas.width = image.naturalWidth;
		canvas.height = image.naturalHeight;
		canvas.getContext('2d')?.drawImage(image, 0, 0, canvas.width, canvas.height);
		if (fill(world.logo.texture, canvas, alive)) world.logo.material.opacity = 1;
	});
	const light = loadImage(IMPOSTOR_LIGHT).then((image) => {
		fill(world.impostorLight.texture, image, alive);
	});
	return Promise.allSettled([facades, logo, light]).then(() => undefined);
}
