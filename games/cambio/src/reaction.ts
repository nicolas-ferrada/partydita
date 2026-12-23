// How the star takes the microgame on screen, and how it looks for it: straining while what grows by
// itself grows, the balloon, the stick or the jump's charge; its eyes crossed and its hat knocked off
// while the world holds still after a miss, and back at it right after, since a miss never ends the
// play; as the play ends, jumping for joy where it passed, or taking the blow where it failed; and
// grey and still while out of the game, watching. Otherwise it's at ease, as each microgame has it:
// smiling, or in La cuerda, delighted to jump.
import { inflaGrows, puenteGrows, saltoCharges } from './looks';
import type { Scene } from './runner';
import type { MicrogameId } from './sim';

export type Reaction = 'calm' | 'effort' | 'joy' | 'miss' | 'out';

/** What the star reacts to. */
export interface Situation {
	/** The star is the player, out of the game. */
	readonly out: boolean;
	/** How the microgame ended, as the screen knows it, or null while it plays. */
	readonly passed: boolean | null;
	/** The world holds still after a miss, before the goal or past it. */
	readonly hurt: boolean;
	/** What grows by itself grows (`growsIn`). */
	readonly grows: boolean;
}

/** Whether what grows by itself in `scene` grows now: the balloon, the stick, the jump's charge. */
export function growsIn(scene: Scene): boolean {
	switch (scene.id) {
		case 'infla':
			return inflaGrows(scene.state);
		case 'puente':
			return puenteGrows(scene.state);
		case 'salto':
			return saltoCharges(scene.state);
		default:
			return false;
	}
}

export function reactionOf({ out, passed, hurt, grows }: Situation): Reaction {
	if (out) return 'out';
	if (hurt) return 'miss';
	if (passed !== null) return passed ? 'joy' : 'miss';
	return grows ? 'effort' : 'calm';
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
