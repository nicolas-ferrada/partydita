// The Impostor's lamp: a post behind its table whose curved arm holds a shade over it, a soft beam,
// and its light on the floor and the table top, baked into a texture that loads after the first
// frame.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { backFaces } from '../kit/backFaces';
import { dynamic, noLine } from '../kit/marks';
import { INK, P } from '../kit/palette';
import { add, cyl, v3 } from '../kit/shapes';
import { IMPOSTOR, IMPOSTOR_POST } from '../layout';
import type { SceneKit } from '../sceneKit';

/** The baked light: its texture, empty until it loads, seen from above over a square this wide. */
export interface ImpostorLight {
	readonly texture: THREE.Texture;
}

/** Half the side of the square of floor the baked light covers, in metres. */
const LIGHT_HALF = 1.8;

function bakedLight(parent: THREE.Object3D): ImpostorLight {
	const texture = new THREE.Texture();
	texture.colorSpace = THREE.SRGBColorSpace;
	const floor = new THREE.PlaneGeometry(LIGHT_HALF * 2, LIGHT_HALF * 2);
	floor.rotateX(-Math.PI / 2);
	floor.translate(IMPOSTOR.x, 0.014, IMPOSTOR.z);
	// The table top, mapped by its place on the floor into the same texture.
	const top = new THREE.CircleGeometry(0.93, 48);
	const position = top.getAttribute('position');
	const uv = top.getAttribute('uv');
	for (let i = 0; i < uv.count; i++) {
		uv.setXY(
			i,
			0.5 + position.getX(i) / (LIGHT_HALF * 2),
			0.5 + position.getY(i) / (LIGHT_HALF * 2),
		);
	}
	top.rotateX(-Math.PI / 2);
	top.translate(IMPOSTOR.x, 0.4458, IMPOSTOR.z);
	const material = noLine(
		new THREE.MeshBasicMaterial({
			map: texture,
			transparent: true,
			depthWrite: false,
			blending: THREE.AdditiveBlending,
			toneMapped: false,
			polygonOffset: true,
			polygonOffsetFactor: -2,
		}),
	);
	const both = mergeGeometries([floor, top]);
	if (!both) throw new Error('The plaza could not merge the Impostor light');
	// Its own draw, never merged with the other glows.
	dynamic(add(both, material, 0, 0, 0, parent, { cast: false, receive: false }));
	return { texture };
}

export function buildImpostorLamp(kit: SceneKit, parent: THREE.Object3D): ImpostorLight {
	const { materials, textures, retess } = kit;
	const angle = (IMPOSTOR_POST.deg * Math.PI) / 180;
	const px = IMPOSTOR.x + Math.cos(angle) * IMPOSTOR_POST.r;
	const pz = IMPOSTOR.z + Math.sin(angle) * IMPOSTOR_POST.r;
	const dark = materials.toon(P.dark);
	add(cyl(0.06, 0.07, 2.55, 10), dark, px, 1.275, pz, parent);
	add(cyl(0.15, 0.17, 0.16, 12), dark, px, 0.08, pz, parent);
	const arm = new THREE.QuadraticBezierCurve3(
		v3(px, 2.5, pz),
		v3(px, 3.05, pz),
		v3(IMPOSTOR.x + 0.02, 2.88, IMPOSTOR.z),
	);
	add(new THREE.TubeGeometry(arm, 20, 0.045, 8), dark, 0, 0, 0, parent);
	add(cyl(0.012, 0.012, 0.22, 5), materials.toon(INK), IMPOSTOR.x, 2.78, IMPOSTOR.z, parent);
	// The shade's outside on the shared material, and its inside as a one-sided copy of its own.
	const shade = retess.geometry(new THREE.ConeGeometry(0.24, 0.26, 18, 1, true));
	add(shade, dark, IMPOSTOR.x, 2.56, IMPOSTOR.z, parent);
	add(backFaces(shade), noLine(materials.plainToon(P.dark)), IMPOSTOR.x, 2.56, IMPOSTOR.z, parent);
	add(
		new THREE.CircleGeometry(0.21, 20),
		noLine(materials.basic('#FFF4C8')),
		IMPOSTOR.x,
		2.44,
		IMPOSTOR.z,
		parent,
		{ rx: Math.PI / 2, cast: false },
	);
	const light = bakedLight(parent);
	// The beam is one-sided with its inside as a copy, so it draws once: a double-sided see-through
	// material draws twice, and additive light doesn't care about the order.
	const cone = new THREE.ConeGeometry(1.25, 2.4, 20, 1, true);
	cone.translate(0, -1.2, 0);
	const beam = mergeGeometries([cone, backFaces(cone)]);
	if (!beam) throw new Error('The plaza could not merge the Impostor beam');
	add(
		beam,
		noLine(
			new THREE.MeshBasicMaterial({
				color: '#FFF0C4',
				map: textures.fade,
				transparent: true,
				opacity: 0.16,
				depthWrite: false,
				blending: THREE.AdditiveBlending,
				toneMapped: false,
			}),
		),
		IMPOSTOR.x,
		2.42,
		IMPOSTOR.z,
		parent,
		{ cast: false, receive: false },
	);
	return light;
}
