// Strings of lights along the eaves of the houses, or over the stage: wound round the truss's towers,
// and slung along its beam and across the top of the curtain.
import type * as THREE from 'three';
import { STAGE } from '../../layout';
import type { SceneKit } from '../../sceneKit';
import { HOUSE_DEPTH, housePlaces } from '../../world/houses';
import { drawStrings } from './bulbs';
import { slung, wound, type At, type LightString } from './strings';

/** How far apart the bulbs hang, in metres. */
const SPACING = 0.26;

/** A bulb, and its glow. */
const LOOK = { radius: 0.055, glow: 0.6 } as const;

/** How far in front of a house's face its string hangs, and how far under its eaves. */
const OUT = 0.16;
const UNDER = 0.05;

/** A string along the top of each house's face, slung from one corner to the other. */
function eaves(): LightString[] {
	return housePlaces().map(({ spec, x, z, ry }) => {
		const half = spec.W / 200 - 0.06;
		const y = spec.H / 100 - UNDER;
		const out = HOUSE_DEPTH / 2 + OUT;
		// The house's own frame turned round the vertical by ry, as the house is: its face is +z.
		const place = (along: number): At => ({
			x: x + along * Math.cos(ry) + out * Math.sin(ry),
			y,
			z: z - along * Math.sin(ry) + out * Math.cos(ry),
		});
		return slung(place(-half), place(half), 0.14, SPACING);
	});
}

/** The truss's towers, its beam and the deck's front, as stage.ts and truss.ts build them. */
const TOWERS = [STAGE.x0 + 0.25, STAGE.x1 - 0.25] as const;
const TRUSS_Z = -6.75;
const BEAM_TOP = 3.95;

function overStage(): LightString[] {
	const towers = TOWERS.map((x, i) =>
		wound(
			{ x, z: TRUSS_Z, low: STAGE.h + 0.15, high: BEAM_TOP - 0.1, foot: 0.27, top: 0.27 },
			3.5,
			SPACING,
			i * Math.PI,
		),
	);
	const front = TRUSS_Z + 0.24;
	const [left, right] = TOWERS;
	/** A string from one tower to the other at `y`, in `swags`, each sagging `sag`. */
	const across = (y: number, swags: number, sag: number): LightString[] =>
		Array.from({ length: swags }, (_, i) => {
			const from = left + ((right - left) * i) / swags;
			const to = left + ((right - left) * (i + 1)) / swags;
			return slung({ x: from, y, z: front }, { x: to, y, z: front }, sag, SPACING);
		});
	// Along the beam, and lower down, across the top of the curtain, under the stage lights.
	return [...towers, ...across(BEAM_TOP, 2, 0.22), ...across(3.05, 3, 0.3)];
}

/** Lights over the houses or the stage, in `colors`, into `parent`. */
export function buildLights(
	kit: SceneKit,
	parent: THREE.Object3D,
	over: 'houses' | 'stage',
	colors: readonly string[],
): void {
	drawStrings(kit, parent, over === 'houses' ? eaves() : overStage(), colors, LOOK);
}
