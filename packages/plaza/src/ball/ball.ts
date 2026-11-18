// The plaza's ball, a piece of its own fetched after the plaza's first frame: a beach ball on the
// paving, rolled by each kick it's told of from when that began, kicked by the player, walking into
// it, with a tap or a click on it, or the kick key or button with it near, and making dizzy whoever
// it rolls into.
import * as THREE from 'three';
import type { Crowd } from '../avatars/crowd';
import { facing } from '../blend';
import { watchGamepads } from '../input/gamepads';
import { markHull } from '../kit/marks';
import type { Obstacle } from '../nav/grid';
import { BRIGHT } from '../kit/palette';
import { groundHeight } from '../nav/walkable';
import type { TierSettings } from '../quality/tiers';
import type { SceneKit } from '../sceneKit';
import type { StuntPlayer } from '../stunts/play';
import type { TapTarget } from '../walking';
import { createHits } from './hits';
import { nudge, shot, touches } from './kicks';
import { AT_SPOT, BALL, hopAt, plazaWith, rollFrom, type BallKick, type Roll } from './roll';

/** The kick key, by where it sits on the keyboard (KeyboardEvent.code). */
const KICK_KEY = 'Space';

/** The controller's kick button in the standard mapping: X, the left one of the right cluster. */
const KICK_BUTTON = 2;

/** How far from the ball a tap or a click still lands on it, in metres: about a finger's width. */
const PICK = BALL.radius + 0.25;

/** The ball's caps, round its two poles. */
const CAP = '#FFFFFF';

/** How far from the ball's middle, up or down, its caps start, as a share of its radius. */
const CAP_FROM = 0.85;

/** More than this in a frame, in metres, the ball was put somewhere else rather than rolled. */
const JUMP = 1;

export interface BallOptions {
	readonly kit: SceneKit;
	/** The page's window: its keys, its gamepads and its focus. */
	readonly window: Window;
	readonly crowd: Crowd;
	/** The player's avatar in the crowd. */
	readonly player: number;
	/**
	 * The ground taken up now besides the plaza's own, as a season's pieces take it, which the ball
	 * bounces off as walking keeps off it.
	 */
	readonly ground: () => readonly Obstacle[];
	/** Whether the player walks now, and so may kick: never at a table or behind a menu. */
	readonly walks: () => boolean;
	/** Walks the player to (x, z), as a tap on the ground there does. */
	readonly walkTo: (x: number, z: number) => void;
	/** Called with each kick the player gives the ball, which doesn't move it. */
	readonly onKick: (kick: BallKick) => void;
	/** A clock in milliseconds that never goes back, which the kicks' starts are on. */
	readonly now: () => number;
	/** The stunts, once their piece has come, which make dizzy whoever the ball rolls into. */
	readonly stunts: () => Pick<StuntPlayer, 'play' | 'playing'> | undefined;
	/** Whether avatar `id` is drawn: the ball hits nobody who isn't. */
	readonly drawn: (id: number) => boolean;
}

export interface Ball {
	/** The ball as the scene draws it, to compile and put in it. */
	readonly object: THREE.Object3D;
	/**
	 * Rolls the ball as `kick` sends it, from `startedAt` on the clock, or with null, rests it at its
	 * spot, in place of how it rolled before.
	 */
	roll(kick: BallKick | null, startedAt: number): void;
	/** A tap or a click on it: a kick within reach, or else a walk to it that kicks it on arrival. */
	readonly tap: TapTarget;
	/** Draws it as `tier` says: its ink line only where the plaza's are drawn. */
	setTier(tier: TierSettings): void;
	/** Stops listening, and takes it out of the scene and off the GPU. */
	dispose(): void;
}

/** A beach ball: its gores in the plaza's bright colors, round between white caps. */
function beachBall(thickness: number): THREE.BufferGeometry {
	const gores = BRIGHT.length;
	// Three segments to a gore, so that each triangle falls in one.
	const geometry = new THREE.SphereGeometry(BALL.radius, gores * 3, 12).toNonIndexed();
	const position = geometry.getAttribute('position');
	const colors = new Float32Array(position.count * 3);
	const color = new THREE.Color();
	for (let i = 0; i < position.count; i += 3) {
		let x = 0;
		let y = 0;
		let z = 0;
		for (let j = i; j < i + 3; j++) {
			x += position.getX(j);
			y += position.getY(j);
			z += position.getZ(j);
		}
		const around = Math.atan2(z, x) / (2 * Math.PI) + 1;
		const cap = Math.abs(y / 3) > BALL.radius * CAP_FROM;
		color.set(cap ? CAP : (BRIGHT[Math.floor(around * gores) % gores] ?? CAP));
		for (let j = i; j < i + 3; j++) color.toArray(colors, j * 3);
	}
	geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
	// The ink line's thickness, as the plaza's merged hulls take it, to share their program.
	const thick = new Float32Array(position.count).fill(thickness);
	geometry.setAttribute('aThick', new THREE.BufferAttribute(thick, 1));
	return geometry;
}

export function createBall(options: BallOptions): Ball {
	const { kit, window, crowd, player: me, ground, walks, walkTo, onKick, now } = options;
	const hits = createHits({ stunts: options.stunts, drawn: options.drawn });
	const geometry = beachBall(kit.outline.thickness);
	const material = kit.materials.toonWith('#ffffff', { vertexColors: true });
	const mesh = new THREE.Mesh(geometry, material);
	mesh.castShadow = true;
	mesh.receiveShadow = true;
	const hull = markHull(new THREE.Mesh(geometry, kit.outline.perVertexMaterial()));
	hull.castShadow = false;
	hull.receiveShadow = false;
	const object = new THREE.Group();
	// For whoever looks into the scene, as a check comparing two pages: where the ball is.
	object.name = 'ball';
	object.add(mesh, hull);

	let rolling: Roll = AT_SPOT;
	let power = 0;
	let started = 0;
	// Where it is on this frame, and was on the last one.
	const at = { x: AT_SPOT.rest.x, z: AT_SPOT.rest.z };
	const last = { x: at.x, z: at.z };
	// Where the player was on the last frame, and how far they moved since, to tell which way they
	// walk.
	const from = { x: Number.NaN, z: Number.NaN };
	const moved = { x: 0, z: 0 };
	// Whether the player has kicked it since they last stood apart from it: one kick per touch.
	let kicked = false;
	// A tap on it out of reach walks the player there, and they shoot it as they get there.
	let aimed = false;
	let padHeld = false;
	let disposed = false;
	const axis = new THREE.Vector3();
	const turn = new THREE.Quaternion();
	const sphere = new THREE.Sphere(new THREE.Vector3(), PICK);
	const pads = watchGamepads(window);

	/** Puts it where it is `t` seconds after its kick. */
	const place = (t: number): void => {
		rolling.at(t, at);
		const hop = kit.reducedMotion ? 0 : hopAt(power, t);
		object.position.set(at.x, groundHeight(at.x, at.z) + BALL.radius + hop, at.z);
		// Rolling turns it about the line across its way, as far round as it went.
		const dx = at.x - last.x;
		const dz = at.z - last.z;
		const went = Math.sqrt(dx * dx + dz * dz);
		if (went > 1e-6 && went < JUMP) {
			axis.set(dz / went, 0, -dx / went);
			object.quaternion.premultiply(turn.setFromAxisAngle(axis, went / BALL.radius));
		}
		last.x = at.x;
		last.z = at.z;
	};

	const kick = (made: BallKick): void => {
		kicked = true;
		aimed = false;
		onKick(made);
	};

	/** A press: the player shoots the ball if it's in their reach, and says whether they did. */
	const shoot = (): boolean => {
		const player = crowd.find(me);
		if (!player || !walks() || player.sit.value > 0.5) return false;
		const made = shot(player, player.facing.value, at);
		if (!made) return false;
		crowd.face(me, facing(player.x, player.z, at.x, at.z));
		kick(made);
		return true;
	};

	/** Whether a key or a button press is the plaza's: no control has the focus to take it. */
	const forThePlaza = (): boolean => {
		const { activeElement, body } = window.document;
		return activeElement === null || activeElement === body;
	};

	const onKey = (event: KeyboardEvent): void => {
		if (event.code !== KICK_KEY || event.repeat || event.defaultPrevented) return;
		if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
		// It shoots rather than scroll whatever the page could.
		if (forThePlaza() && shoot()) event.preventDefault();
	};
	window.addEventListener('keydown', onKey);

	kit.onFrame((dt) => {
		if (disposed) return;
		const t = (now() - started) / 1000;
		place(t);
		hits.to(t, crowd.avatars);
		const held = pads.held(KICK_BUTTON);
		if (held && !padHeld && forThePlaza()) shoot();
		padHeld = held;
		const player = crowd.find(me);
		if (!player) return;
		// Nowhere on the first frame.
		moved.x = Number.isNaN(from.x) ? 0 : player.x - from.x;
		moved.z = Number.isNaN(from.z) ? 0 : player.z - from.z;
		from.x = player.x;
		from.z = player.z;
		const walking = walks() && player.sit.value < 0.5;
		// Steered, or sitting down, the player gave up the walk a tap on it set off.
		if (!walking || player.steer !== null) aimed = false;
		if (!touches(player, at)) {
			kicked = false;
			return;
		}
		if (kicked || !walking) return;
		const made = aimed ? shot(player, player.facing.value, at) : nudge(player, moved, dt, at);
		if (made) kick(made);
	});

	return {
		object,
		roll(next, startedAt) {
			rolling = next ? rollFrom(next, plazaWith(ground())) : AT_SPOT;
			power = next?.power ?? 0;
			started = startedAt;
			const t = (now() - started) / 1000;
			// Put there rather than rolled: no turn for the jump.
			rolling.at(t, last);
			place(t);
			hits.follow(rolling, t);
		},
		tap(raycaster) {
			sphere.center.copy(object.position);
			if (!raycaster.ray.intersectsSphere(sphere)) {
				aimed = false;
				return false;
			}
			if (shoot()) return true;
			aimed = true;
			walkTo(at.x, at.z);
			return true;
		},
		setTier(tier) {
			hull.visible = tier.outlines;
		},
		dispose() {
			if (disposed) return;
			disposed = true;
			window.removeEventListener('keydown', onKey);
			pads.dispose();
			object.removeFromParent();
			geometry.dispose();
			material.dispose();
		},
	};
}
