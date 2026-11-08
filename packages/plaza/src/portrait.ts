// Characters' portraits, as the plaza draws them: a character's head and shoulders, in the plaza's
// parts, light and ink, on its dusk sky, rendered once to a picture. One renderer draws every
// portrait in turn, on a small canvas of its own that's never shown, so that a page holds one WebGL
// context for all of them however many players it shows: a browser keeps only a few.
import type { Character } from '@partydita/protocol';
import * as THREE from 'three';
import { PORTRAIT_DUSK, portraitDesign } from './avatars/character';
import { ARM } from './avatars/design';
import { createAvatarMeshes } from './avatars/meshes';
import { restPose } from './avatars/pose';
import { disposeScene } from './dispose';
import { createMaterials } from './kit/materials';
import { createOutline } from './outline';
import { duskLights } from './world/light';

export interface PortraitRenderer {
	/**
	 * Renders `character`'s portrait, and settles with it as a square PNG picture, once the ones
	 * asked for before it are done. Rejects if it can't, as once the context is lost.
	 */
	render(character: Character): Promise<Blob>;
	/** Frees the canvas's context and every GPU resource. The renderer can't be used afterwards. */
	dispose(): void;
}

export interface PortraitRendererOptions {
	/**
	 * Called once if the canvas's WebGL context is lost: the renderer renders nothing more, and is
	 * to be disposed of.
	 */
	readonly onLost?: () => void;
}

/**
 * A portrait's side, in pixels: sharp at the biggest an avatar shows, 64 CSS pixels, on a screen of
 * up to 3 pixels to each.
 */
const PORTRAIT_SIZE = 192;

/** Turned this far from facing the camera, in radians: a little, so its accessory shows its side. */
const TURN = -0.15;
/** The camera's field of view, in degrees, as the plaza's. */
const FOV = 30;
/**
 * What the camera frames, in metres from the avatar's feet: its face in the middle, with a top
 * hat's crown, the tallest thing an avatar wears, above it, and a straw hat's brim, the widest, at
 * its sides.
 */
const FRAME = { middle: 0.66, half: 0.66 } as const;
/** How far above the middle of the frame the camera looks down from, in metres. */
const RISE = 0.2;
/**
 * How thick the ink lines are drawn, as the plaza's outline scales them: thicker than the plaza
 * draws them, since a portrait shows small, down to a line of text's height.
 */
const INK_SCALE = 9;

/** The portrait's dusk sky, as a texture the scene is drawn on. */
function duskSky(): THREE.Texture {
	const canvas = document.createElement('canvas');
	canvas.width = 1;
	canvas.height = 64;
	const context = canvas.getContext('2d');
	if (context) {
		const [top, bottom] = PORTRAIT_DUSK;
		const gradient = context.createLinearGradient(0, 0, 0, canvas.height);
		gradient.addColorStop(0, top);
		gradient.addColorStop(1, bottom);
		context.fillStyle = gradient;
		context.fillRect(0, 0, canvas.width, canvas.height);
	}
	const texture = new THREE.CanvasTexture(canvas);
	texture.colorSpace = THREE.SRGBColorSpace;
	return texture;
}

/** How often to ask whether the GPU has done a portrait, in milliseconds. */
const POLL_MS = 8;

/**
 * Settles once the GPU has done all `gl` was asked so far, asking now and then rather than waiting
 * on it. Rejects if the context is lost.
 */
const done = (gl: WebGL2RenderingContext): Promise<void> =>
	new Promise((resolve, reject) => {
		const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
		if (fence === null) {
			reject(new Error('The portrait’s context was lost.'));
			return;
		}
		gl.flush();
		const ask = (): void => {
			const status = gl.clientWaitSync(fence, 0, 0);
			if (status === gl.TIMEOUT_EXPIRED) {
				setTimeout(ask, POLL_MS);
				return;
			}
			gl.deleteSync(fence);
			if (status === gl.WAIT_FAILED) reject(new Error('The portrait’s context was lost.'));
			else resolve();
		};
		ask();
	});

/**
 * The picture just drawn on `gl`'s canvas, bottom row first, read back without holding up the
 * page: copied on the GPU, and read once the GPU has done it. Reading it at once, as a canvas's
 * `toBlob` does, would wait for all the GPU has queued, the plaza's frames included, and for a
 * program to compile the first time it's drawn with.
 */
async function readBack(gl: WebGL2RenderingContext): Promise<Uint8Array> {
	const bytes = PORTRAIT_SIZE * PORTRAIT_SIZE * 4;
	const buffer = gl.createBuffer();
	gl.bindBuffer(gl.PIXEL_PACK_BUFFER, buffer);
	gl.bufferData(gl.PIXEL_PACK_BUFFER, bytes, gl.STREAM_READ);
	gl.readPixels(0, 0, PORTRAIT_SIZE, PORTRAIT_SIZE, gl.RGBA, gl.UNSIGNED_BYTE, 0);
	gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
	try {
		await done(gl);
		const pixels = new Uint8Array(bytes);
		gl.bindBuffer(gl.PIXEL_PACK_BUFFER, buffer);
		gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, pixels);
		gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
		return pixels;
	} finally {
		gl.deleteBuffer(buffer);
	}
}

/** A picture's `pixels`, bottom row first, as a PNG. */
function pictureOf(pixels: Uint8Array): Promise<Blob> {
	const canvas = document.createElement('canvas');
	canvas.width = PORTRAIT_SIZE;
	canvas.height = PORTRAIT_SIZE;
	// Kept in memory rather than on the GPU, so that encoding it reads nothing back from there.
	const context = canvas.getContext('2d', { willReadFrequently: true });
	if (!context) return Promise.reject(new Error('The portrait could not be encoded.'));
	const image = context.createImageData(PORTRAIT_SIZE, PORTRAIT_SIZE);
	const row = PORTRAIT_SIZE * 4;
	for (let y = 0; y < PORTRAIT_SIZE; y++) {
		const from = (PORTRAIT_SIZE - 1 - y) * row;
		image.data.set(pixels.subarray(from, from + row), y * row);
	}
	context.putImageData(image, 0, 0);
	return new Promise((resolve, reject) => {
		canvas.toBlob((blob) => {
			if (blob) resolve(blob);
			else reject(new Error('The portrait could not be encoded.'));
		}, 'image/png');
	});
}

/**
 * Creates a renderer of portraits, which renders nothing until asked. Throws, leaving nothing
 * behind, where the device can't draw WebGL2.
 */
export function createPortraitRenderer(options: PortraitRendererOptions = {}): PortraitRenderer {
	const canvas = document.createElement('canvas');
	const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
	const scene = new THREE.Scene();
	const free = (): void => {
		disposeScene(scene);
		if (scene.background instanceof THREE.Texture) scene.background.dispose();
		renderer.dispose();
		renderer.forceContextLoss();
	};
	try {
		renderer.setPixelRatio(1);
		renderer.setSize(PORTRAIT_SIZE, PORTRAIT_SIZE, false);
		scene.background = duskSky();

		const { sky, sun } = duskLights();
		scene.add(sky, sun, sun.target);
		const outline = createOutline();
		outline.scale.value = INK_SCALE;
		const meshes = createAvatarMeshes({ materials: createMaterials(), outline }, 'near');
		scene.add(meshes.group);
		// Standing at rest, as an avatar that stands in the plaza holds its arms.
		const pose = { ...restPose(), facing: TURN, arms: [ARM.down, ARM.down] as [number, number] };

		const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 20);
		const half = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
		camera.position.set(0, FRAME.middle + RISE, FRAME.half / half);
		camera.lookAt(0, FRAME.middle, 0);
		camera.updateProjectionMatrix();

		let lost = false;
		let disposed = false;
		const onLost = (): void => {
			if (lost) return;
			lost = true;
			options.onLost?.();
		};
		canvas.addEventListener('webglcontextlost', onLost);

		const draw = async (character: Character): Promise<Blob> => {
			if (lost || disposed) throw new Error('The portrait renderer can no longer draw.');
			meshes.assign([{ design: portraitDesign(character), dimmed: false }]);
			meshes.update([pose]);
			// In the background where the browser can, so that a program a portrait needs first never
			// holds up a frame of the plaza while it compiles.
			await renderer.compileAsync(scene, camera);
			if (lost || disposed) throw new Error('The portrait renderer can no longer draw.');
			renderer.render(scene, camera);
			// three.js draws only with WebGL2, whatever its types allow.
			const pixels = await readBack(renderer.getContext() as WebGL2RenderingContext);
			if (lost || disposed) throw new Error('The portrait renderer can no longer draw.');
			return pictureOf(pixels);
		};

		// One at a time, in the order asked: they share the one avatar and the one canvas.
		let last: Promise<unknown> = Promise.resolve();
		return {
			render(character) {
				const next = last.then(() => draw(character));
				last = next.catch(() => {});
				return next;
			},
			dispose() {
				if (disposed) return;
				disposed = true;
				canvas.removeEventListener('webglcontextlost', onLost);
				free();
			},
		};
	} catch (error) {
		free();
		throw error;
	}
}
