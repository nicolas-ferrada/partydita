// How the star takes the microgame on screen, and how it looks for it: straining while the button
// is held to blow up a balloon, grow a stick, charge a jump or smash down a tower, jumping for joy
// once it passed, its eyes crossed and its hat knocked off once it failed, or once its run ended on
// a miss past the goal, which still passed, as the scene shows the miss, and grey and still while
// out of the game, watching. Otherwise it's at ease, as each microgame has it: smiling, or in La
// cuerda, delighted to jump.
import type { MicrogameId } from './sim';

export type Reaction = 'calm' | 'effort' | 'joy' | 'miss' | 'out';

/** What the star reacts to. */
export interface Situation {
	/** The star is the player, out of the game. */
	readonly out: boolean;
	/** How the microgame ended, as the screen knows it, or null while it plays. */
	readonly passed: boolean | null;
	/** The run ended on a miss, before the goal or past it. */
	readonly missed: boolean;
	/**
	 * The button is held where holding it strains: blowing up a balloon, growing a stick, charging a
	 * jump, smashing down a tower.
	 */
	readonly held: boolean;
}

export function reactionOf({ out, passed, missed, held }: Situation): Reaction {
	if (out) return 'out';
	if (passed !== null) return passed && !missed ? 'joy' : 'miss';
	return held ? 'effort' : 'calm';
}

/** How the star looks, reacting. */
export interface Pose {
	/** Its face, one of the flat drawing's. */
	readonly face: 'happy' | 'effort' | 'joy' | 'ko';
	/** What it wears on its head flew off. */
	readonly knocked: boolean;
	/** It jumps for joy, among sparkles. */
	readonly cheer: boolean;
	/** Grey and faded, out of the game. */
	readonly grey: boolean;
}

/** Each microgame's face at ease. */
const CALM: Readonly<Record<MicrogameId, Pose['face']>> = {
	infla: 'happy',
	cuerda: 'joy',
	carril: 'happy',
	apila: 'happy',
	puente: 'happy',
	salto: 'happy',
	tronco: 'happy',
	bajar: 'happy',
};

export function poseOf(reaction: Reaction, id: MicrogameId): Pose {
	const face =
		reaction === 'calm'
			? CALM[id]
			: reaction === 'effort'
				? 'effort'
				: reaction === 'joy'
					? 'joy'
					: 'ko';
	return {
		face,
		knocked: reaction === 'miss',
		cheer: reaction === 'joy',
		grey: reaction === 'out',
	};
}
