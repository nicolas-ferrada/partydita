// Where a pose draws an avatar's body, as a matrix in the body's own units, for what goes on the body
// besides its own parts: the stunts' pieces on its face, and the spot its mouth shows at.
import * as THREE from 'three';
import { SCALE, TIP_PIVOT } from './body';
import type { Pose } from './pose';

const UP = new THREE.Vector3(0, 1, 0);
/** How high a body's middle is in its own units, which it tips over about (`TIP_PIVOT`). */
const PIVOT = TIP_PIVOT / SCALE;

// Made once: each call writes them over.
const piece = new THREE.Matrix4();
const tipping = new THREE.Matrix4();
const at = new THREE.Vector3();
const turn = new THREE.Quaternion();
const size = new THREE.Vector3();
const tilt = new THREE.Euler();

/**
 * Writes where `pose` draws its body into `out`, in the body's own units, as the avatars' meshes
 * place it (meshes.ts): turned and sized, tipped over and squashed about its middle, then leaning and
 * rolling, its breath left out, so that what's on its face stays there whatever the body does.
 * Returns `out`.
 */
export function bodyFrame(pose: Readonly<Pose>, out: THREE.Matrix4): THREE.Matrix4 {
	out.compose(
		at.set(pose.x, pose.y, pose.z),
		turn.setFromAxisAngle(UP, pose.facing),
		size.setScalar(SCALE * pose.scale),
	);
	if (pose.tip !== 0 || pose.squash !== 0) {
		const wide = 1 + pose.squash / 2;
		tipping
			.makeTranslation(0, PIVOT, 0)
			.multiply(piece.makeRotationX(pose.tip))
			.multiply(piece.makeTranslation(0, -PIVOT, 0))
			.multiply(piece.makeScale(wide, 1 - pose.squash, wide));
		out.multiply(tipping);
	}
	tilt.set(pose.lean, 0, pose.sway);
	piece.compose(at.set(0, pose.hop, 0), turn.setFromEuler(tilt), size.set(1, 1, 1));
	return out.multiply(piece);
}
