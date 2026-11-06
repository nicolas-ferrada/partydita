// Glows: a quad that always faces the camera, and a cloud of glowing points.
import * as THREE from 'three';
import { dynamic, noLine } from './marks';

export interface GlowOptions {
	readonly color: string;
	readonly width: number;
	readonly height: number;
	readonly opacity: number;
}

/**
 * A glow that faces the camera, like a sprite, drawn as a mesh: it shares the see-through unlit
 * program with the other glows, where a sprite would need one of its own.
 */
export function glowQuad(
	map: THREE.Texture,
	{ color, width, height, opacity }: GlowOptions,
	parent: THREE.Object3D,
): THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial> {
	const material = noLine(
		new THREE.MeshBasicMaterial({
			map,
			color,
			transparent: true,
			opacity,
			depthWrite: false,
			blending: THREE.AdditiveBlending,
		}),
	);
	const mesh = dynamic(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), material));
	mesh.scale.set(width, height, 1);
	const parentTurn = new THREE.Quaternion();
	const cameraTurn = new THREE.Quaternion();
	mesh.onBeforeRender = (_renderer, _scene, camera) => {
		camera.getWorldQuaternion(cameraTurn);
		if (mesh.parent) {
			mesh.quaternion.copy(
				mesh.parent.getWorldQuaternion(parentTurn).invert().multiply(cameraTurn),
			);
		} else {
			mesh.quaternion.copy(cameraTurn);
		}
		mesh.updateMatrixWorld();
	};
	parent.add(mesh);
	return mesh;
}

/** Glowing points of `size` world units, one per position, each with its own color. */
export function glowPoints(
	map: THREE.Texture,
	positions: Float32Array,
	colors: Float32Array,
	size: number,
	opacity: number,
	parent: THREE.Object3D,
): THREE.Points<THREE.BufferGeometry, THREE.PointsMaterial> {
	const geometry = new THREE.BufferGeometry();
	geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
	geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
	const material = new THREE.PointsMaterial({
		size,
		map,
		vertexColors: true,
		transparent: true,
		opacity,
		depthWrite: false,
		blending: THREE.AdditiveBlending,
		sizeAttenuation: true,
	});
	const points = new THREE.Points(geometry, material);
	points.frustumCulled = false;
	parent.add(points);
	return points;
}
