// What someone in the audience voted, as their screen keeps it. The room keeps each member's last
// vote with no view of it, so the screen keeps the last vote the room took and the changes sent
// since, still on their way: the newest of those shows on the halves at once, and the reveal rings
// what shows as theirs, never the seat's. A change the room refuses goes, so that what shows falls back to the
// newest still on its way or to the last taken, never to one it refused; one that got no answer
// stays on its way, as "Try again" sends the same, until the room answers it. Every action goes
// through the votes on its way to the room, so that the room's answer to a vote is heard, after
// "Try again" too. The device keeps what shows (`keptVote`), so that a reload finds it, until the
// dilemma's reveal. Nothing here is logged.
import type { ActionOutcome, GameContext, KeptVote, VoteQuestion } from '@partydita/game-kit';
import type { Action, DilemmaSide } from '@partydita/protocol';
import { DILEMMA } from './lobby/options';
import type { Screen } from './screen';

/** A vote someone in the audience sent. */
export interface Vote {
	/** The dilemma it picks in, by its index. */
	readonly index: number;
	readonly choice: DilemmaSide;
}

/** The votes as the screen keeps them. A snapshot, replaced whole by the next one. */
export interface VotesState {
	/** The last vote the room took. */
	readonly taken: Vote | null;
	/** The votes sent since on this dilemma, on their way or unanswered, oldest first. */
	readonly pending: readonly Vote[];
}

export const NO_VOTES: VotesState = { taken: null, pending: [] };

/** How the room answered a vote. */
export type VoteAnswer = 'taken' | 'refused' | 'unanswered';

/**
 * The side kept as the vote on the dilemma `index`: the newest on its way, else the last the room
 * took; null for none, or one on another dilemma.
 */
export function votedOn(votes: VotesState, index: number): DilemmaSide | null {
	const shown = votes.pending[votes.pending.length - 1] ?? votes.taken;
	return shown?.index === index ? shown.choice : null;
}

/** The votes once `vote` goes out: on its way, after any of its dilemma, an earlier one's gone. */
export function voteSent(votes: VotesState, vote: Vote): VotesState {
	return {
		taken: votes.taken,
		pending: [...votes.pending.filter(({ index }) => index === vote.index), vote],
	};
}

/**
 * The votes once the room answered `vote`: taken, it's the last taken, and none sent before it is on
 * its way any more, since the room answered past them; refused, it's no longer on its way; with no
 * answer, it stays, as the room may have it. A vote on an earlier dilemma never stands for a later
 * one's.
 */
export function voteAnswered(votes: VotesState, vote: Vote, answer: VoteAnswer): VotesState {
	if (answer === 'unanswered') return votes;
	const at = votes.pending.indexOf(vote);
	if (answer === 'refused') {
		return at < 0 ? votes : { ...votes, pending: votes.pending.filter((one) => one !== vote) };
	}
	const later = votes.taken !== null && votes.taken.index > vote.index;
	return {
		taken: later ? votes.taken : vote,
		pending: at < 0 ? votes.pending : votes.pending.slice(at + 1),
	};
}

export interface Votes {
	/** A store's subscribe: calls `run` with the votes now and on every change. */
	subscribe(run: (votes: VotesState) => void): () => void;
	readonly state: VotesState;
	/**
	 * The room's `act`, which the screen's asks send every action through, so that the room's answer
	 * to a vote is heard, after "Try again" too. Any other action goes by as it is.
	 */
	readonly act: GameContext['act'];
	/** Marks `action` as the vote `vote`, before it's sent. */
	cast(action: Action<string>, vote: Vote): void;
}

/**
 * The dilemma someone in the audience picks in now, as their device keeps their vote on it: told
 * from the same one of another game by when its pick closes. Null where they have none, as at its
 * reveal, and for a member of the room.
 */
export function audienceQuestionOf(
	screen: Pick<Screen, 'game' | 'inAudience'>,
): VoteQuestion | null {
	const { game } = screen;
	if (!screen.inAudience || game?.phase !== 'choose') return null;
	return { game: DILEMMA, key: `${game.view.index}@${game.view.closesAt}` };
}

/**
 * The votes a screen starts from: the vote the device kept on the dilemma on screen, as the last the
 * room took, as after a reload; none where it kept none, or no side.
 */
export function keptVotesOn(
	kept: KeptVote,
	screen: Pick<Screen, 'game' | 'inAudience'>,
): VotesState {
	const question = audienceQuestionOf(screen);
	if (question === null || screen.game === null) return NO_VOTES;
	const choice = kept.of(question);
	return choice === 0 || choice === 1
		? { taken: { index: screen.game.view.index, choice }, pending: [] }
		: NO_VOTES;
}

/** The votes of a game's screen, over the room's `act`, from `start`. */
export function createVotes(act: GameContext['act'], start: VotesState = NO_VOTES): Votes {
	let state = start;
	const runs = new Set<(votes: VotesState) => void>();
	const cast = new WeakMap<Action<string>, Vote>();

	const set = (next: VotesState): void => {
		if (next === state) return;
		state = next;
		for (const run of [...runs]) run(state);
	};

	/** What the room answered `vote`, heard, and how to try once more where it didn't answer. */
	const heard = async (vote: Vote, answer: Promise<ActionOutcome>): Promise<ActionOutcome> => {
		const outcome = await answer;
		if (outcome.ok || outcome.why === 'refused') {
			set(voteAnswered(state, vote, outcome.ok ? 'taken' : 'refused'));
			return outcome;
		}
		return { ...outcome, retry: () => heard(vote, outcome.retry()) };
	};

	return {
		subscribe(run) {
			// Its own entry, so that subscribing the same function twice ends only one of them.
			const entry = (now: VotesState): void => run(now);
			runs.add(entry);
			entry(state);
			return () => {
				runs.delete(entry);
			};
		},
		get state() {
			return state;
		},
		act(action, options) {
			const vote = cast.get(action);
			if (vote === undefined) return act(action, options);
			set(voteSent(state, vote));
			return heard(vote, act(action, options));
		},
		cast(action, vote) {
			cast.set(action, vote);
		},
	};
}
