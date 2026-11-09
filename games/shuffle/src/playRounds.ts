// Each round of the match, played in the round's place with the app's round player, as the room says
// which is in progress: one mount a round, so that a new round, or one that replaced a skipped one,
// is played anew, never the round before given another room. A round goes as the room leaves it, and
// as its place does. Its room follows the match's while it's in progress, and holds as it last was
// once the room has moved on, so that a round's game never draws the spin or the standings.
import type { GameSnapshot, MountedGame, Readable, RoundPlayer } from '@partydita/game-kit';
import { roundIn, type RoundInPlay } from './round';

/**
 * The room of the round `round`, read from the match's snapshot `from`, as its game draws it, now
 * and on every change, from the match's `match`, while it's in progress.
 */
function followRound(
	match: Readable<GameSnapshot>,
	round: RoundInPlay,
	from: GameSnapshot,
): Readable<GameSnapshot> {
	// One room for each of the match's snapshots, read anew only from a new one: a read of it, as the
	// app's for a moment, mustn't swap it for a copy, which the round would then be told of as a
	// change once the room moves on, while its game plays its exit.
	let read = from;
	let last = round.room;
	const follow = (snapshot: GameSnapshot): GameSnapshot => {
		if (snapshot === read) return last;
		read = snapshot;
		const now = roundIn(snapshot);
		if (now?.key === round.key) last = now.room;
		return last;
	};
	return {
		subscribe(run) {
			let told: GameSnapshot | undefined;
			return match.subscribe((snapshot) => {
				const room = follow(snapshot);
				if (room === told) return;
				told = room;
				run(room);
			});
		},
		get state() {
			return follow(match.state);
		},
	};
}

/**
 * Plays the round in progress in `place` with `player`, from the match's room `match`, and each one
 * after it, until the function it returns, which lets the round in progress go.
 */
export function playRounds(
	player: Pick<RoundPlayer, 'play'>,
	match: Readable<GameSnapshot>,
	place: HTMLElement,
): () => void {
	let playing: { readonly key: string; readonly round: MountedGame } | undefined;
	let over = false;
	const letGo = (): void => {
		const gone = playing;
		playing = undefined;
		void gone?.round.unmount();
	};
	const stop = match.subscribe((snapshot) => {
		if (over) return;
		const round = roundIn(snapshot);
		if (round?.key === playing?.key) return;
		letGo();
		if (round === null) return;
		playing = {
			key: round.key,
			round: player.play(round.game, place, followRound(match, round, snapshot)),
		};
	});
	return () => {
		over = true;
		stop();
		letGo();
	};
}
