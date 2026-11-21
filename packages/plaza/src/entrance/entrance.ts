// One of Partydita's team coming into the room, a piece of its own that the plaza fetches after its
// first frame, as it does its stunts: a beam of light that comes down from the sky on them, stays on
// them as they move, and fades; the piñata's confetti bursting over them as it lands; and a fanfare,
// played through the page's sound then. It makes all it draws once, as it comes, which every
// entrance plays again: the beam, drawn with the program the plaza's other beams are, and the
// flakes, with the instanced toon. With less motion, nothing of it moves: only the fanfare plays.
import * as THREE from 'three';
import { instancedToon } from '../kit/instancedToon';
import { dynamic } from '../kit/marks';
import { BRIGHT, P } from '../kit/palette';
import { burst, piecePool, stepPieces } from '../pinata/motion';
import { flakeGeometry, instanceColors, instanced, placePieces } from '../pinata/pieces';
import { buildBeam } from '../props/beam';
import type { Tier } from '../quality/tiers';
import { createRandom } from '../random';
import type { SceneKit } from '../sceneKit';
import type { PlazaSound } from '../sound';
import { beamGlow, beamReach, landsWithin, WAIT } from './motion';

/** The fanfare's file, and its gain under the player's volume. */
const FANFARE = new URL('./fanfare.mp3', import.meta.url).href;
const FANFARE_GAIN = 0.8;

/**
 * The beam: how high over them it shines from, out of the plaza's sight, and how wide it lands, in
 * metres; its warm light, and how bright it is at its brightest, where it lands, so that whoever it
 * shines on still shows through it.
 */
const BEAM = { sky: 9, radius: 0.85, color: '#FFE9A8', opacity: 0.45 } as const;

/** How high over their feet the confetti bursts, in metres: over their head and their name. */
const BURST_OVER = 1.7;

/** How many flakes it throws on each tier: few on the lowest. */
const FLAKES: Readonly<Record<Tier, number>> = { high: 56, medium: 40, low: 14 };
const MOST_FLAKES = Math.max(...Object.values(FLAKES));

/** Where someone is drawn, on the ground, with how high they're lifted. */
export type Where = (
	id: string,
) => { readonly x: number; readonly y: number; readonly z: number } | null;

export interface EntrancesOptions {
	readonly kit: SceneKit;
	/** Where the room's `id` is drawn now, or null while they aren't. */
	readonly where: Where;
	/** The page's sound, or none for silence. */
	readonly sound: PlazaSound | undefined;
	/** The quality tier it draws at first. */
	readonly tier: Tier;
}

export interface Entrances {
	/** What it draws, to put in the scene. */
	readonly object: THREE.Object3D;
	/**
	 * Plays the entrance on `id`: once they're drawn, within a few seconds, the beam comes down on
	 * them and stays on them as they move, the confetti bursts over them and the fanfare plays as it
	 * lands. A new one takes the beam over from one under way. With less motion, the fanfare alone,
	 * at once. Says whether it draws anything.
	 */
	play(id: string): boolean;
	/** Ends the one under way at once, its beam and its confetti gone. */
	end(): void;
	/** Draws as `tier` says: how many flakes it throws. */
	setTier(tier: Tier): void;
}

export function createEntrances({ kit, where, sound, tier }: EntrancesOptions): Entrances {
	const object = dynamic(new THREE.Group());
	const beam = buildBeam(kit, {
		color: BEAM.color,
		length: BEAM.sky,
		radius: BEAM.radius,
		opacity: BEAM.opacity,
		bright: 'end',
	});
	beam.visible = false;
	const light = beam.material as THREE.MeshBasicMaterial;
	object.add(beam);

	const random = createRandom(0x7ea4);
	const flakes = piecePool('confetti', MOST_FLAKES, random);
	const flakeMesh = instanced(
		flakeGeometry(),
		instancedToon(kit.materials.gradientMap),
		MOST_FLAKES,
	);
	instanceColors(
		flakeMesh.geometry,
		flakes.map((_, i) => [BRIGHT[(i * 5) % BRIGHT.length] ?? P.pink]),
	);
	placePieces(flakeMesh, flakes);
	object.add(flakeMesh);
	sound?.load([FANFARE]);

	let thrown = FLAKES[tier];
	let flakesOut = false;
	// The one under way: on whom, how long it has waited for them to be drawn, and how far into it
	// it is once they are.
	let playing: { readonly id: string; waited: number; t: number | null } | null = null;

	const fanfare = (): void => sound?.play(FANFARE, FANFARE_GAIN);

	const end = (): void => {
		playing = null;
		beam.visible = false;
		for (const flake of flakes) flake.life = flake.age;
		flakesOut = false;
		placePieces(flakeMesh, flakes);
	};

	kit.onFrame((dt) => {
		if (flakesOut) {
			flakesOut = stepPieces(flakes, dt);
			placePieces(flakeMesh, flakes);
		}
		if (playing === null) return;
		const at = where(playing.id);
		if (playing.t === null) {
			playing.waited += dt;
			if (at === null) {
				if (playing.waited > WAIT) playing = null;
				return;
			}
			playing.t = 0;
		}
		const was = playing.t;
		const t = was + dt;
		playing.t = t;
		const glow = beamGlow(t);
		// Gone from the plaza meanwhile, or over: the confetti falls on.
		if (at === null || glow <= 0) {
			playing = null;
			beam.visible = false;
			return;
		}
		beam.visible = true;
		beam.position.set(at.x, at.y + BEAM.sky, at.z);
		beam.scale.set(1, beamReach(t), 1);
		light.opacity = BEAM.opacity * glow;
		if (landsWithin(was, t)) {
			if (burst(flakes, thrown, { x: at.x, y: at.y + BURST_OVER, z: at.z }, random, false) > 0)
				flakesOut = true;
			fanfare();
		}
	});

	return {
		object,
		play(id) {
			if (kit.reducedMotion) {
				fanfare();
				return false;
			}
			playing = { id, waited: 0, t: null };
			beam.visible = false;
			return true;
		},
		end,
		setTier(next) {
			thrown = FLAKES[next];
		},
	};
}
