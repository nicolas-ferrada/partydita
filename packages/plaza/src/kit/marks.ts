// The marks the static merge reads: which materials are a plain color, how thick a mesh's ink line
// is, and which objects move and so stay out of the merge.
import type { Material, Object3D } from 'three';

interface MaterialMarks {
	/** A lit flat color, which the merge turns into a vertex color of one shared material. */
	plain?: boolean;
	/** An unlit flat color, which the merge turns into a vertex color of another. */
	plainBasic?: boolean;
	/** The ink line's thickness, where 0 draws none. */
	outline?: number;
}

interface ObjectMarks {
	/** It moves, so the merge leaves it and everything under it alone. */
	dynamic?: boolean;
	/** It is an ink line already, which the merge never outlines again. */
	hull?: boolean;
}

const materialMarks = (material: Material): MaterialMarks => material.userData as MaterialMarks;
const objectMarks = (object: Object3D): ObjectMarks => object.userData as ObjectMarks;

export function markPlain<T extends Material>(material: T): T {
	materialMarks(material).plain = true;
	return material;
}

export function markPlainBasic<T extends Material>(material: T): T {
	materialMarks(material).plainBasic = true;
	return material;
}

/** No ink line around the meshes with this material. */
export function noLine<T extends Material>(material: T): T {
	materialMarks(material).outline = 0;
	return material;
}

/** A thinner ink line than the default around the meshes with this material. */
export function thinLine<T extends Material>(material: T, thickness = 0.002): T {
	materialMarks(material).outline = thickness;
	return material;
}

/** Marks an object as moving: the merge leaves it and everything under it alone. */
export function dynamic<T extends Object3D>(object: T): T {
	objectMarks(object).dynamic = true;
	return object;
}

export function markHull<T extends Object3D>(object: T): T {
	objectMarks(object).hull = true;
	return object;
}

export const isPlain = (material: Material): boolean => materialMarks(material).plain === true;

export const isPlainBasic = (material: Material): boolean =>
	materialMarks(material).plainBasic === true;

/** The ink line's thickness the material asks for, or undefined for the default. */
export const outlineOf = (material: Material): number | undefined =>
	materialMarks(material).outline;

export const isHull = (object: Object3D): boolean => objectMarks(object).hull === true;

/** Whether the object, or any object above it, moves. */
export function isDynamic(object: Object3D | null): boolean {
	for (let o = object; o; o = o.parent) if (objectMarks(o).dynamic) return true;
	return false;
}
