// The player's walking, from every input: steered while the keys, a stick or a drag on the plaza
// point somewhere, and otherwise off to wherever a tap or a mouse's press lands on the ground, and
// after a mouse's press while it's held, unless something on the plaza takes the tap or the press.
import * as THREE from 'three';
import { LOCAL_PLAYER } from './avatars/avatars';
import type { Crowd } from './avatars/crowd';
import type { DragRing } from './dragRing';
import { dragDirection, type PagePoint } from './input/drag';
import { watchGamepads } from './input/gamepads';
import { groundDirection } from './input/ground';
import { watchKeyboard } from './input/keyboard';
import { watchPresses } from './input/pointer';
import { combine, isStill, STILL } from './input/screen';
import type { Marker } from './marker';

/**
 * Something a tap or a mouse's press may land on before the ground, such as a table. Given a ray
 * from the camera through it, it takes it if the ray hits it, and says whether it did.
 */
export type TapTarget = (raycaster: THREE.Raycaster) => boolean;

export interface WalkingOptions {
	/** The page's window: its keys, its gamepads and its focus. */
	readonly window: Window;
	/** What the plaza is drawn on, where the taps and the drags land. */
	readonly canvas: HTMLElement;
	readonly camera: THREE.Camera;
	readonly crowd: Crowd;
	readonly marker: Marker;
	/** What draws a drag's stick while it steers. */
	readonly ring: DragRing;
	/**
	 * Tried in order on a tap or a mouse's press, before the ground: the first that takes it has it.
	 */
	readonly targets: readonly TapTarget[];
	/**
	 * How far the ground under a mouse's held press moves, in metres, before the walk goes after it
	 * again: about the walking grid's cell, so that a new path is sought only where it could end
	 * somewhere new.
	 */
	readonly followStep: number;
	/**
	 * Whether the player walks now. While not, as when seated at a table, neither the keys, the
	 * stick, a tap, a drag nor a mouse's press moves the player or stands them up, and the keys and
	 * the presses are left to the page.
	 */
	readonly walks: () => boolean;
}

export interface Walking {
	/**
	 * Steers the player by the keys, the stick and the drag held now: on every frame, before the
	 * crowd moves.
	 */
	update(): void;
	/** Stops listening to every input. */
	dispose(): void;
}

export function createWalking(options: WalkingOptions): Walking {
	const { window, canvas, camera, crowd, marker, ring, targets, followStep, walks } = options;
	const keyboard = watchKeyboard(window, walks);
	const gamepads = watchGamepads(window);
	const raycaster = new THREE.Raycaster();
	const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
	const tapped = new THREE.Vector2();
	const hit = new THREE.Vector3();
	const ahead = new THREE.Vector3();
	let steering = false;
	// The drag on the plaza while it lasts, from where it went down to where it is now.
	let drag: { from: PagePoint; to: PagePoint } | null = null;
	// Where a mouse's press on the plaza is while it's held, and where on the ground its walk last
	// went, if it went anywhere since the press or since the keys or a stick last let go.
	let held: PagePoint | null = null;
	const aim = new THREE.Vector3();
	let aimed: THREE.Vector3 | null = null;

	/**
	 * Takes the focus off whatever control has it: walking returns the focus to the plaza, so that
	 * the action button acts on the plaza rather than on that control.
	 */
	const blur = (): void => {
		const { activeElement, body } = window.document;
		if (activeElement && activeElement !== body && 'blur' in activeElement)
			(activeElement as HTMLElement).blur();
	};

	/** Casts the ray from the camera through (x, y) on the page: false while the canvas has no size. */
	const rayThrough = ({ x, y }: PagePoint): boolean => {
		const rect = canvas.getBoundingClientRect();
		if (!(rect.width > 0 && rect.height > 0)) return false;
		tapped.set(((x - rect.left) / rect.width) * 2 - 1, -((y - rect.top) / rect.height) * 2 + 1);
		raycaster.setFromCamera(tapped, camera);
		return true;
	};
	/** Walks the player to where the ray meets the ground, and marks it: false above the horizon. */
	const walkToGround = (): boolean => {
		if (!raycaster.ray.intersectPlane(ground, hit)) return false;
		const goal = crowd.walkTo(LOCAL_PLAYER, hit.x, hit.z);
		marker.show(goal.x, goal.z);
		aimed = aim.copy(hit);
		return true;
	};
	/**
	 * A tap or a mouse's press at `at`: the first target that takes it has it, and otherwise it walks
	 * to the ground there. Whether no target took it.
	 */
	const press = (at: PagePoint): boolean => {
		if (!walks() || !rayThrough(at)) return false;
		if (targets.some((target) => target(raycaster))) return false;
		// While the keys or a stick steer the player, they have it: a walk to the ground waits for
		// them to let go. Above the horizon, it meets only the sky.
		if (!steering && walkToGround()) blur();
		return true;
	};
	/**
	 * Walks after a mouse's press held at `at`, once the ground under it is a step from where its
	 * walk last went. It looks on every frame, as the camera follows the player: a press held still
	 * ahead of them keeps them walking that way.
	 */
	const follow = (at: PagePoint): void => {
		if (!rayThrough(at) || !raycaster.ray.intersectPlane(ground, hit)) return;
		if (aimed !== null && Math.hypot(hit.x - aimed.x, hit.z - aimed.z) < followStep) return;
		walkToGround();
	};
	const presses = watchPresses(canvas, {
		takes: walks,
		onTap: (at) => void press(at),
		onDrag: (from, to) => {
			// One the player no longer walks by, as once they sit down, is over.
			if (!walks()) {
				presses.cancel();
				return;
			}
			drag = { from, to };
			ring.show(from, to);
		},
		onDragEnd: () => {
			drag = null;
			ring.hide();
		},
		onPress: (at) => {
			aimed = null;
			if (!press(at)) return false;
			held = at;
			return true;
		},
		onHold: (at) => {
			held = at;
		},
		onHoldEnd: () => {
			held = null;
		},
	});
	// A drag or a mouse's press whose end the page may never hear of, with the focus gone elsewhere,
	// is let go, as the keys are, so the avatar never walks on by itself.
	const letGo = (): void => presses.cancel();
	const onVisibility = (): void => {
		if (window.document.visibilityState !== 'visible') letGo();
	};
	window.addEventListener('blur', letGo);
	window.document.addEventListener('visibilitychange', onVisibility);

	return {
		update() {
			const on = walks();
			if (!on && (drag !== null || held !== null)) presses.cancel();
			const dragged = drag === null ? STILL : dragDirection(drag.from, drag.to);
			const way = on ? combine(combine(keyboard.direction(), gamepads.stick()), dragged) : STILL;
			if (isStill(way)) {
				if (steering) crowd.steer(LOCAL_PLAYER, 0, 0);
				steering = false;
				if (held !== null) follow(held);
				return;
			}
			if (!steering) blur();
			steering = true;
			// Once the keys and the stick let go, a mouse's press still held walks after it at once.
			aimed = null;
			camera.getWorldDirection(ahead);
			const along = groundDirection(way, { x: ahead.x, z: ahead.z });
			crowd.steer(LOCAL_PLAYER, along.x, along.z);
		},
		dispose() {
			keyboard.dispose();
			gamepads.dispose();
			presses.dispose();
			window.removeEventListener('blur', letGo);
			window.document.removeEventListener('visibilitychange', onVisibility);
		},
	};
}
