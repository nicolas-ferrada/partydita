// Whom the plaza's ball hits as it rolls: tested at each of its steps against each character
// standing or walking, never one seated. Rolled into hard enough, a character gets dizzy, with its
// boing, once a hit however many steps the ball takes to roll through them, and not again while a
// stunt still plays on them. Nothing of it changes the ball's way, which is the kick's alone and the
// same on every screen: whom it hits is each screen's own, from where it draws everyone, and goes
// nowhere else.
import { REACTION_SECONDS } from '../cues';
import type { StuntMove } from '../stunts/list';
import type { StuntPlayer } from '../stunts/play';
import { TOUCH } from './kicks';
import { STEP, type Roll } from './roll';

/** Rolling at someone slower than this, in metres per second, the ball only bumps them. */
export const HARD = 1;

/**
 * The most of its steps a frame tests: those of the last quarter of a second. A frame drawn after
 * longer, as the plaza shows again once it was hidden, tests only those, since where everyone
 * stands now says nothing of where they stood before.
 */
export const LATEST = Math.round(0.25 / STEP);

/** A character as the ball tests it: where it is on the ground, and how far it sits. */
export interface Body {
	/** Its id in the crowd. */
	readonly id: number;
	readonly x: number;
	readonly z: number;
	/** 0 standing, 1 seated, and where it's going: 1 as it sits down. */
	readonly sit: { readonly value: number; readonly goal: number };
}

/** What a hit plays, as the stunts take it. */
const DIZZY: StuntMove = { stunt: 'dizzy' };

/** The square of how far the ball's middle is from a character's as it touches them. */
const TOUCH2 = TOUCH * TOUCH;

/** Whether `body` stands or walks: neither seated, nor sitting down, nor still halfway up. */
const standing = (body: Body): boolean => body.sit.goal === 0 && body.sit.value < 0.5;

export interface HitsOptions {
	/** The stunts, once their piece has come: until then, the ball hits nobody. */
	readonly stunts: () => Pick<StuntPlayer, 'play' | 'playing'> | undefined;
	/** Whether avatar `id` is drawn: the ball hits nobody who isn't. */
	readonly drawn: (id: number) => boolean;
}

export interface Hits {
	/**
	 * Follows `roll`, `t` seconds after its kick, in place of the one before: nobody touches the ball
	 * yet, and none of the steps it rolled before then are tested.
	 */
	follow(roll: Roll, t: number): void;
	/**
	 * Tests each step the ball rolled since the last one tested, up to `t` seconds after its kick,
	 * against each of `bodies` where they are now, and makes dizzy whoever it rolls into.
	 */
	to(t: number, bodies: readonly Body[]): void;
}

export function createHits({ stunts, drawn }: HitsOptions): Hits {
	let roll: Roll | null = null;
	// The last of its steps tested.
	let tested = 0;
	// Whom the ball touched on the last step tested, by their ids in the crowd.
	const touching = new Set<number>();
	// Kept from step to step, so that testing makes no garbage.
	const here = { x: 0, z: 0 };
	const before = { x: 0, z: 0 };

	/** The ball rolled into avatar `id`: dizzy, unless it's in a stunt already, or isn't drawn. */
	const hit = (id: number): void => {
		const player = stunts();
		if (!player || !drawn(id)) return;
		for (const r of player.playing) if (r.avatar === id) return;
		player.play([id], DIZZY, REACTION_SECONDS);
	};

	/** Tests the ball's step `n` of `rolling` against each of `bodies`. */
	const test = (rolling: Roll, n: number, bodies: readonly Body[]): void => {
		rolling.stepAt(n, here);
		rolling.stepAt(n - 1, before);
		const vx = (here.x - before.x) / STEP;
		const vz = (here.z - before.z) / STEP;
		for (const body of bodies) {
			const dx = body.x - here.x;
			const dz = body.z - here.z;
			const d2 = dx * dx + dz * dz;
			if (d2 >= TOUCH2 || !standing(body)) {
				touching.delete(body.id);
				continue;
			}
			// Still touching them from a step before: the same hit, or none.
			if (touching.has(body.id)) continue;
			touching.add(body.id);
			// How fast it rolls at them, along the way from it to them: none away from them, as from
			// whoever kicked it, or walks into it from behind.
			const d = Math.sqrt(d2);
			const toward = d > 0 ? (dx * vx + dz * vz) / d : Math.sqrt(vx * vx + vz * vz);
			if (toward >= HARD) hit(body.id);
		}
	};

	return {
		follow(next, t) {
			roll = next;
			tested = Math.max(0, Math.floor(t / STEP));
			touching.clear();
		},
		to(t, bodies) {
			if (roll === null) return;
			const now = Math.min(roll.steps, Math.floor(t / STEP));
			if (!(now > tested)) return;
			for (let n = Math.max(tested + 1, now - LATEST + 1); n <= now; n++) test(roll, n, bodies);
			tested = now;
			// At rest, it hits nobody more until it's kicked again.
			if (tested >= roll.steps) touching.clear();
		},
	};
}
