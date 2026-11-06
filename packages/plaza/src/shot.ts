// Camera shots as data: where the camera looks from and at, and how wide. A shot framed for one
// screen shape is refit to another, and a camera takes a shot.
import { MathUtils, type PerspectiveCamera } from 'three';

export interface Point {
	readonly x: number;
	readonly y: number;
	readonly z: number;
}

export interface Shot {
	/** Around the target, in degrees: 0 looks from +x, 90 from +z. */
	readonly az: number;
	/** Above the ground, in degrees. */
	readonly el: number;
	/** From the target, in metres. */
	readonly dist: number;
	/** The vertical field of view, in degrees. */
	readonly fov: number;
	readonly target: Point;
	/** Moves the image's center, in screen units (-1 to 1), so the subject sits off center. */
	readonly shift: readonly [number, number];
}

const tanHalf = (degrees: number): number => Math.tan(MathUtils.degToRad(degrees) / 2);

/** The shot from `position` looking at `target`. */
export function shotFrom(position: Point, target: Point, fov: number): Shot {
	const dx = position.x - target.x;
	const dy = position.y - target.y;
	const dz = position.z - target.z;
	const dist = Math.hypot(dx, dy, dz);
	return {
		az: MathUtils.radToDeg(Math.atan2(dz, dx)),
		el: MathUtils.radToDeg(Math.asin(dy / dist)),
		dist,
		fov,
		target,
		shift: [0, 0],
	};
}

/** Where the camera stands for a shot. */
export function cameraPosition({ az, el, dist, target }: Shot): Point {
	const a = MathUtils.degToRad(az);
	const e = MathUtils.degToRad(el);
	return {
		x: target.x + Math.cos(a) * Math.cos(e) * dist,
		y: target.y + Math.sin(e) * dist,
		z: target.z + Math.sin(a) * Math.cos(e) * dist,
	};
}

/**
 * A shot framed for screens of `refAspect` (width over height), refit to `aspect`. A narrower
 * screen keeps the same width of the scene in view: the vertical field of view opens up to
 * `maxFov`, then the camera steps back. A wider screen keeps the shot as framed.
 */
export function fit(ref: Shot, refAspect: number, aspect: number, maxFov: number): Shot {
	if (aspect >= refAspect) return ref;
	const halfWidth = tanHalf(ref.fov) * refAspect;
	const fov = Math.min(maxFov, MathUtils.radToDeg(2 * Math.atan(halfWidth / aspect)));
	const dist = ref.dist * (halfWidth / (tanHalf(fov) * aspect));
	return { ...ref, fov, dist };
}

/**
 * The shot `k` of the way from `a` to `b`, 0 being `a` and 1 being `b`. It goes around the short
 * way, and the camera stays aimed at a target moving between theirs.
 */
export function mixShots(a: Shot, b: Shot, k: number): Shot {
	const mix = (from: number, to: number): number => from + (to - from) * k;
	const turn = b.az - a.az;
	const shortTurn = turn - 360 * Math.floor((turn + 180) / 360);
	return {
		az: a.az + shortTurn * k,
		el: mix(a.el, b.el),
		dist: mix(a.dist, b.dist),
		fov: mix(a.fov, b.fov),
		target: {
			x: mix(a.target.x, b.target.x),
			y: mix(a.target.y, b.target.y),
			z: mix(a.target.z, b.target.z),
		},
		shift: [mix(a.shift[0], b.shift[0]), mix(a.shift[1], b.shift[1])],
	};
}

/** Points the camera for a shot on a screen of `aspect`. */
export function applyShot(camera: PerspectiveCamera, shot: Shot, aspect: number): void {
	const { x, y, z } = cameraPosition(shot);
	camera.fov = shot.fov;
	camera.aspect = aspect;
	camera.position.set(x, y, z);
	camera.lookAt(shot.target.x, shot.target.y, shot.target.z);
	camera.updateProjectionMatrix();
	const m = camera.projectionMatrix.elements;
	m[8] = -shot.shift[0];
	m[9] = -shot.shift[1];
	camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
	camera.updateMatrixWorld(true);
}
