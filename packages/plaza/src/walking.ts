// The player's walking, from every input: steered while the keys or a stick point somewhere, and
// otherwise off to wherever a tap lands on the ground, unless something on the plaza takes the tap.
import * as THREE from 'three';
import { LOCAL_PLAYER } from './avatars/avatars';
import type { Crowd } from './avatars/crowd';
import { watchGamepads } from './input/gamepads';
import { groundDirection } from './input/ground';
import { watchKeyboard } from './input/keyboard';
import { watchTaps } from './input/pointer';
import { combine, isStill, STILL } from './input/screen';
import type { Marker } from './marker';

/**
 * Something a tap may land on before the ground, such as a table. Given a ray from the camera
 * through the tap, it takes the tap if the ray hits it, and says whether it did.
 */
export type TapTarget = (raycaster: THREE.Raycaster) => boolean;

export interface WalkingOptions {
	/** The page's window: its keys, its gamepads and its focus. */
	readonly window: Window;
	/** What the plaza is drawn on, where the taps land. */
	readonly canvas: HTMLElement;
	readonly camera: THREE.Camera;
	readonly crowd: Crowd;
	readonly marker: Marker;
	/** Tried in order on a tap, before the ground: the first that takes the tap has it. */
	readonly targets: readonly TapTarget[];
	/**
	 * Whether the player walks now. While not, as when seated at a table, neither the keys, the
	 * stick nor a tap moves the player or stands them up, and the keys are left to the page.
	 */
	readonly walks: () => boolean;
}

export interface Walking {
	/** Steers the player by the keys and the stick held now: on every frame, before the crowd moves. */
	update(): void;
	/** Stops listening to every input. */
	dispose(): void;
}

export function createWalking(options: WalkingOptions): Walking {
	const { window, canvas, camera, crowd, marker, targets, walks } = options;
	const keyboard = watchKeyboard(window, walks);
	const gamepads = watchGamepads(window);
	const raycaster = new THREE.Raycaster();
	const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
	const tapped = new THREE.Vector2();
	const hit = new THREE.Vector3();
	const ahead = new THREE.Vector3();
	let steering = false;

	/**
	 * Takes the focus off whatever control has it: walking returns the focus to the plaza, so that
	 * the action button acts on the plaza rather than on that control.
	 */
	const blur = (): void => {
		const { activeElement, body } = window.document;
		if (activeElement && activeElement !== body && 'blur' in activeElement)
			(activeElement as HTMLElement).blur();
	};

	const onTap = (x: number, y: number): void => {
		if (!walks()) return;
		const rect = canvas.getBoundingClientRect();
		if (!(rect.width > 0 && rect.height > 0)) return;
		tapped.set(((x - rect.left) / rect.width) * 2 - 1, -((y - rect.top) / rect.height) * 2 + 1);
		raycaster.setFromCamera(tapped, camera);
		if (targets.some((target) => target(raycaster))) return;
		// While the keys or a stick steer the player, they have it: a walk to the ground waits for
		// them to let go.
		if (steering) return;
		// Above the horizon, a tap meets only the sky.
		if (!raycaster.ray.intersectPlane(ground, hit)) return;
		const goal = crowd.walkTo(LOCAL_PLAYER, hit.x, hit.z);
		marker.show(goal.x, goal.z);
		blur();
	};
	const stopTaps = watchTaps(canvas, onTap);

	return {
		update() {
			const way = walks() ? combine(keyboard.direction(), gamepads.stick()) : STILL;
			if (isStill(way)) {
				if (steering) crowd.steer(LOCAL_PLAYER, 0, 0);
				steering = false;
				return;
			}
			if (!steering) blur();
			steering = true;
			camera.getWorldDirection(ahead);
			const along = groundDirection(way, { x: ahead.x, z: ahead.z });
			crowd.steer(LOCAL_PLAYER, along.x, along.z);
		},
		dispose() {
			keyboard.dispose();
			gamepads.dispose();
			stopTaps();
		},
	};
}
