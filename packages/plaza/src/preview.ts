// A character's preview, as the plaza draws it: one avatar, in the plaza's parts, light and ink,
// alone on a small canvas of its own, turned a little to show what it wears. It draws a frame only
// when the character or the canvas's size changes, and nothing in between.
import type { Character } from '@partydita/protocol';
import { zoomOf } from '@partydita/ui/zoom';
import * as THREE from 'three';
import { designFor } from './avatars/character';
import { ARM } from './avatars/design';
import { createAvatarMeshes } from './avatars/meshes';
import { restPose } from './avatars/pose';
import { disposeScene } from './dispose';
import { createMaterials } from './kit/materials';
import { createOutline } from './outline';
import { thickFor } from './thickness';
import { duskLights } from './world/light';

export interface CharacterPreview {
	/** Draws player `id` wearing `character`, with the mood and the gaze their id gives them. */
	show(id: string, character: Character): void;
	/** Removes the canvas and frees every GPU resource. The preview can't be used afterwards. */
	dispose(): void;
}

export interface CharacterPreviewOptions {
	/**
	 * Called once if the canvas's WebGL context is lost: the preview draws nothing more, and is to
	 * be disposed of.
	 */
	readonly onLost?: () => void;
}

/** Turned this far from facing the camera, in radians: the accessory shows its side too. */
const TURN = -0.4;
/** The camera's field of view, in degrees, as the plaza's. */
const FOV = 30;
/**
 * What the camera frames, in metres from the avatar's feet: up to a top hat's crown, the tallest
 * thing an avatar wears, and as wide as the body and its arms.
 */
const FRAME = { bottom: -0.04, top: 1.34, halfWidth: 0.62 } as const;
/** How far above the middle of the frame the camera looks down from, in metres. */
const RISE = 0.35;
/** The sharpest the canvas draws at, in pixels per CSS pixel of the screen, as the plaza's high tier. */
const MAX_PIXEL_RATIO = 2;

/**
 * Creates a preview in `host`, whose canvas fills it and follows its size. It draws nothing until
 * `show`. Throws, leaving nothing behind, where the device can't draw WebGL2.
 */
export function createCharacterPreview(
	host: HTMLElement,
	options: CharacterPreviewOptions = {},
): CharacterPreview {
	const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
	const canvas = renderer.domElement;
	const scene = new THREE.Scene();
	const free = (): void => {
		disposeScene(scene);
		renderer.dispose();
		renderer.forceContextLoss();
		canvas.remove();
	};
	try {
		renderer.setClearColor(0x000000, 0);
		canvas.style.display = 'block';
		canvas.style.width = '100%';
		canvas.style.height = '100%';
		host.append(canvas);

		const { sky, sun } = duskLights();
		scene.add(sky, sun, sun.target);
		const outline = createOutline();
		const meshes = createAvatarMeshes({ materials: createMaterials(), outline }, 'near');
		scene.add(meshes.group);
		// Standing at rest, as an avatar that stands in the plaza holds its arms.
		const pose = { ...restPose(), facing: TURN, arms: [ARM.down, ARM.down] as [number, number] };
		const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 20);
		const middle = (FRAME.bottom + FRAME.top) / 2;

		let shown = false;
		let lost = false;
		const draw = (): void => {
			if (!shown || lost) return;
			const width = Math.max(1, host.clientWidth);
			const height = Math.max(1, host.clientHeight);
			// At the screen's pixels it covers, where the page's zoom grows its own.
			const ratio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
			renderer.setPixelRatio(ratio * zoomOf(host));
			renderer.setSize(width, height, false);
			// Far enough for the whole frame to fit the canvas's shape, whichever way it's longer.
			const aspect = width / height;
			const half = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
			const fitHeight = (FRAME.top - FRAME.bottom) / 2 / half;
			const fitWidth = FRAME.halfWidth / (half * aspect);
			const distance = Math.max(fitHeight, fitWidth);
			camera.aspect = aspect;
			camera.position.set(0, middle + RISE, distance);
			camera.lookAt(0, middle, 0);
			camera.updateProjectionMatrix();
			outline.scale.value = thickFor(height);
			renderer.render(scene, camera);
		};

		const onLost = (): void => {
			if (lost) return;
			lost = true;
			options.onLost?.();
		};
		canvas.addEventListener('webglcontextlost', onLost);
		const observer = new ResizeObserver(draw);
		observer.observe(host);

		let disposed = false;
		return {
			show(id, character) {
				if (disposed) return;
				meshes.assign([{ design: designFor(id, character), dimmed: false }]);
				meshes.update([pose]);
				shown = true;
				draw();
			},
			dispose() {
				if (disposed) return;
				disposed = true;
				observer.disconnect();
				canvas.removeEventListener('webglcontextlost', onLost);
				free();
			},
		};
	} catch (error) {
		free();
		throw error;
	}
}
