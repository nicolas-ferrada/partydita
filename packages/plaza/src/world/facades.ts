// The houses' painted facades: one plane per house, all nine merged into one draw and mapped into
// the half-size facade atlas, which loads after the first frame.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { noLine } from '../kit/marks';
import { HOUSE_DEPTH, type House } from './houses';

/**
 * The atlas: 1010×508 pixels, with each house's drawing as [x, y, w, h] in its pixels, in the
 * houses' order, packed in two rows with at least 4 empty pixels between them, so a drawing's
 * filtered edge doesn't pick up its neighbor.
 */
const FACADE_ATLAS = {
	w: 1010,
	h: 508,
	rects: [
		[2, 2, 221, 254],
		[812, 274, 196, 232],
		[230, 2, 246, 264],
		[480, 2, 206, 239],
		[698, 2, 241, 259],
		[2, 270, 216, 234],
		[620, 270, 184, 214],
		[422, 270, 188, 224],
		[224, 270, 186, 224],
	],
} as const;

/** How far in front of the house's wall the facade stands, so the two never fight. */
const LIFT = 0.012;

/**
 * The facades' mesh and its texture, empty until the atlas loads: the facades are cut out of it
 * (alpha test), so until then they draw nothing over the plain walls.
 */
export function buildFacades(houses: readonly House[], root: THREE.Object3D): THREE.Texture {
	const texture = new THREE.Texture();
	texture.colorSpace = THREE.SRGBColorSpace;
	texture.anisotropy = 4;
	const { w, h, rects } = FACADE_ATLAS;
	const planes = houses.map(({ spec, matrix }, i) => {
		const [x, y, rw, rh] = rects[i] ?? [0, 0, 0, 0];
		const u0 = x / w;
		const u1 = (x + rw) / w;
		const v1 = 1 - y / h;
		const v0 = 1 - (y + rh) / h;
		// The drawing is 16 cm wider than the house and 74 cm taller, for its roof line.
		const pw = (spec.W + 16) / 100;
		const ph = (spec.H + 74) / 100;
		const py = spec.H / 100 + 0.66 - ph / 2;
		const plane = new THREE.PlaneGeometry(pw, ph);
		const uv = plane.getAttribute('uv');
		for (let k = 0; k < uv.count; k++) {
			uv.setXY(k, u0 + uv.getX(k) * (u1 - u0), v0 + uv.getY(k) * (v1 - v0));
		}
		plane.applyMatrix4(
			new THREE.Matrix4().multiplyMatrices(
				matrix,
				new THREE.Matrix4().makeTranslation(0, py, HOUSE_DEPTH / 2 + LIFT),
			),
		);
		return plane.toNonIndexed();
	});
	const geometry = mergeGeometries(planes);
	if (!geometry) throw new Error('The plaza could not merge the facades');
	const material = noLine(
		new THREE.MeshBasicMaterial({ map: texture, alphaTest: 0.5, toneMapped: false }),
	);
	const mesh = new THREE.Mesh(geometry, material);
	mesh.matrixAutoUpdate = false;
	root.add(mesh);
	return texture;
}
