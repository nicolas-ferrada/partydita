// The strip's cues on the avatars: who points at whom, who stands out for their turn, and
// reactions, each a mood and a gesture for a moment. The game names everyone by their id in the
// room, and on every step each one is found among the avatars there, so a member who comes later
// picks up their cue and one who goes drops it. The crowd draws each cue on its goals.
import { NO_CUE, type Crowd, type Cue, type Gesture } from './avatars/crowd';
import { ARM, type Mood } from './avatars/design';
import type { Point } from './nav/grid';

/** A reaction an avatar shows for a moment. */
export type Reaction = 'surprise' | 'suspicion' | 'joy';

/** The cues that hold until the next ones, by the room's ids. */
export interface StripCues {
	/** Who points at whom, by who points. */
	readonly pointing: Readonly<Record<string, string>>;
	/** Whose turn it is, who stands out, or null. */
	readonly turn: string | null;
}

export const NO_CUES: StripCues = { pointing: {}, turn: null };

/** How each reaction shows: its mood, and how it holds its arms and leans meanwhile. */
const REACTIONS: { readonly [R in Reaction]: { readonly mood: Mood; readonly gesture: Gesture } } =
	{
		// Arms flung out, leaning back.
		surprise: { mood: 'wow', gesture: { arms: [1.05, 1.05], lean: -0.12 } },
		// Leaning in, from under heavy lids.
		suspicion: { mood: 'sus', gesture: { arms: [0.3, 0.3], lean: 0.12 } },
		// Both arms up.
		joy: { mood: 'grin', gesture: { arms: [ARM.up, ARM.up], lean: 0 } },
	};

/** How long a reaction shows, in seconds: long enough to be seen in a strip, short of a phase. */
export const REACTION_SECONDS = 2.5;

export interface CueOptions {
	readonly crowd: Pick<Crowd, 'cue'>;
	/** Gives avatars a mood in place of their own, or with null their own back. */
	readonly feel: (ids: readonly number[], mood: Mood | null) => void;
	/** The avatar of the room's `id` in the crowd, if the plaza has one. */
	readonly avatarOf: (id: string) => number | undefined;
	/** Where the camera stands on the ground, which whoever stands out turns to: kept up to date. */
	readonly eye: Point;
	/** A reaction shows its mood alone: its gesture moves only for show. */
	readonly reducedMotion: boolean;
}

export interface Cues {
	/** Holds `cues` from now on, in place of those before. */
	set(cues: StripCues): void;
	/** Shows `reaction` on each of `ids` the plaza has, for a moment, over any it showed. */
	react(ids: readonly string[], reaction: Reaction): void;
	/**
	 * Ends every reaction under way, with each avatar's own mood back at once: for a strip let go,
	 * since a stopped plaza would otherwise finish them whenever it draws again.
	 */
	endReactions(): void;
	/** Ages the reactions and gives each avatar its cue: before the crowd steps. */
	step(dt: number): void;
}

interface Reacting {
	readonly gesture: Gesture | null;
	left: number;
}

export function createCues({ crowd, feel, avatarOf, eye, reducedMotion }: CueOptions): Cues {
	let held: StripCues = NO_CUES;
	/** The avatars reacting, by their id in the crowd. */
	const reacting = new Map<number, Reacting>();
	/** The cue each avatar with one was given. */
	const given = new Map<number, Cue>();
	// Kept from step to step, so that a step makes no garbage.
	const seen = new Set<number>();
	const over: number[] = [];

	/** Gives the avatar its cue, unless it has it already. */
	const give = (avatar: number, pointAt: number | null, standOut: Point | null): void => {
		seen.add(avatar);
		const gesture = reacting.get(avatar)?.gesture ?? null;
		const was = given.get(avatar);
		if (was && was.pointAt === pointAt && was.standOut === standOut && was.gesture === gesture)
			return;
		const cue = { pointAt, standOut, gesture };
		given.set(avatar, cue);
		crowd.cue(avatar, cue);
	};

	return {
		set(cues) {
			held = cues;
		},
		react(ids, reaction) {
			const { mood, gesture } = REACTIONS[reaction];
			const avatars = ids.flatMap((id) => {
				const avatar = avatarOf(id);
				return avatar === undefined ? [] : [avatar];
			});
			for (const avatar of avatars)
				reacting.set(avatar, { gesture: reducedMotion ? null : gesture, left: REACTION_SECONDS });
			feel(avatars, mood);
		},
		endReactions() {
			if (reacting.size === 0) return;
			const ended = [...reacting.keys()];
			reacting.clear();
			feel(ended, null);
		},
		step(dt) {
			over.length = 0;
			for (const [avatar, reaction] of reacting) {
				reaction.left -= dt;
				if (reaction.left > 0) continue;
				reacting.delete(avatar);
				over.push(avatar);
			}
			if (over.length > 0) feel(over, null);
			seen.clear();
			const turn = held.turn === null ? undefined : avatarOf(held.turn);
			for (const id in held.pointing) {
				const from = avatarOf(id);
				const to = held.pointing[id];
				const at = to === undefined ? undefined : avatarOf(to);
				if (from !== undefined && at !== undefined) give(from, at, from === turn ? eye : null);
			}
			if (turn !== undefined && !seen.has(turn)) give(turn, null, eye);
			for (const [avatar, { gesture }] of reacting) {
				if (gesture && !seen.has(avatar)) give(avatar, null, null);
			}
			for (const avatar of given.keys()) {
				if (seen.has(avatar)) continue;
				given.delete(avatar);
				crowd.cue(avatar, NO_CUE);
			}
		},
	};
}
