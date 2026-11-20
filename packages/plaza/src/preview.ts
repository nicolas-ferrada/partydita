// A character's preview, as the plaza draws it: one avatar, in the plaza's parts, light and ink,
// alone on a small canvas of its own, turned a little to show what it wears. It draws a frame when
// the character or the canvas's size changes, and on every screen refresh while a gesture plays,
// and nothing in between.
import type { Character } from '@partydita/protocol';
import { zoomOf } from '@partydita/ui/zoom';
import * as THREE from 'three';
import { designFor } from './avatars/character';
import { ARM, type Design } from './avatars/design';
import {
	GESTURE_LIFT,
	GESTURE_PEAK,
	gestureMood,
	gesturePose,
	type GestureName,
} from './avatars/gestures';
import { createAvatarMeshes } from './avatars/meshes';
import { restPose, type Pose } from './avatars/pose';
import { disposeScene } from './dispose';
import { createMaterials } from './kit/materials';
import { browserScheduler } from './loop';
import { createOutline } from './outline';
import { browserClock, createPreviewPlayer, type GestureFrame } from './previewPlay';
import { thickFor } from './thickness';
import { duskLights } from './world/light';

export interface CharacterPreview {
	/** Draws player `id` wearing `character`, with the mood and the gaze their id gives them. */
	show(id: string, character: Character): void;
	/**
	 * Plays `gesture` on the character from `age` seconds in, as the plaza plays it on an avatar, with
	 * its face, over one under way: a frame on every screen refresh until it ends, then the character
	 * still again. With `still`, as with less motion, it draws the gesture's shape held, once, and the
	 * character as it stands again at its end, with no frame in between.
	 */
	gesture(gesture: GestureName, age: number, still: boolean): void;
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
 * thing an avatar wears, with room over it for the highest a gesture lifts it, and as wide as the
 * body and its arms.
 */
const FRAME = { bottom: -0.04, top: 1.34 + GESTURE_LIFT, halfWidth: 0.62 } as const;
/** How far above the middle of the frame the camera looks down from, in metres. */
const RISE = 0.35;
/** The sharpest the canvas draws at, in pixels per CSS pixel of the screen, as the plaza's high tier. */
const MAX_PIXEL_RATIO = 2;

/** Standing at rest, as an avatar that stands in the plaza holds its arms. */
const standing = (): Pose => ({ ...restPose(), facing: TURN, arms: [ARM.down, ARM.down] });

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
		const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 20);
		const middle = (FRAME.bottom + FRAME.top) / 2;

		let design: Design | null = null;
		let lost = false;
		const render = (): void => {
			if (design === null || lost) return;
			renderer.render(scene, camera);
		};
		/** Fits the canvas and the camera to the host's size now, then draws. */
		const draw = (): void => {
			if (design === null || lost) return;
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
			render();
		};

		/** The gesture whose face the character makes now, or null for its own. */
		let dressedFor: GestureName | null = null;
		const dress = (gesture: GestureName | null): void => {
			if (design === null) return;
			dressedFor = gesture;
			const mood = gesture === null ? null : gestureMood(gesture);
			meshes.assign([{ design: mood === null ? design : { ...design, mood }, dimmed: false }]);
		};
		/** Poses the character as it stands, or in a gesture's frame. */
		const place = (frame: GestureFrame | null): void => {
			if ((frame?.gesture ?? null) !== dressedFor) dress(frame?.gesture ?? null);
			const pose = standing();
			// Held, its shape is the one it holds all the way in, from the first frame to the last.
			if (frame)
				gesturePose(frame.gesture, frame.still ? GESTURE_PEAK : frame.age, frame.still, pose, 0);
			meshes.update([pose]);
		};
		const player = createPreviewPlayer(
			(frame) => {
				place(frame);
				render();
			},
			browserScheduler,
			browserClock,
		);

		const onLost = (): void => {
			if (lost) return;
			lost = true;
			player.stop();
			options.onLost?.();
		};
		canvas.addEventListener('webglcontextlost', onLost);
		const observer = new ResizeObserver(draw);
		observer.observe(host);

		let disposed = false;
		return {
			show(id, character) {
				if (disposed) return;
				design = designFor(id, character);
				dress(dressedFor);
				place(player.now());
				draw();
			},
			gesture(gesture, age, still) {
				if (disposed || lost) return;
				player.play(gesture, age, still);
			},
			dispose() {
				if (disposed) return;
				disposed = true;
				player.stop();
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
