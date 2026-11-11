// A round's room as its game draws it in streamer mode: the one the match hands in, in streamer mode
// only where the match is and the player keeps the round's game's secrets in the card, as they
// switch it, until the round goes. One room for each of the match's, however often it's read, so
// that a round is told only what changed.
import type { GameSnapshot, Readable } from '@partydita/game-kit';
import type { SecretGames } from '../secretGames';

/** A round's room, until the round goes, which `hold` says. */
export interface ChosenRoom extends Readable<GameSnapshot> {
	/**
	 * The round went: a switch no longer reaches it, so that a round playing its exit is told
	 * nothing more once the room has moved on.
	 */
	hold(): void;
}

/** The room of a round of the game `id`, from the match's `room` and the player's `choice`. */
export function chosenSecrets(
	room: Readable<GameSnapshot>,
	id: string,
	choice: Pick<SecretGames, 'subscribe' | 'hides'>,
): ChosenRoom {
	let hides = choice.hides(id);
	let read:
		| { readonly from: GameSnapshot; readonly hides: boolean; readonly room: GameSnapshot }
		| undefined;
	const roomOf = (from: GameSnapshot): GameSnapshot => {
		if (read?.from === from && read.hides === hides) return read.room;
		const shown = from.streamerMode === true && !hides;
		read = { from, hides, room: shown ? { ...from, streamerMode: false } : from };
		return read.room;
	};
	const runs = new Set<() => void>();
	const stop = choice.subscribe(() => {
		const now = choice.hides(id);
		if (now === hides) return;
		hides = now;
		for (const run of [...runs]) run();
	});
	return {
		subscribe(run) {
			let last = room.state;
			let told: GameSnapshot | undefined;
			const tell = (): void => {
				const now = roomOf(last);
				if (now === told) return;
				told = now;
				run(now);
			};
			const unsubscribe = room.subscribe((snapshot) => {
				last = snapshot;
				tell();
			});
			runs.add(tell);
			return () => {
				unsubscribe();
				runs.delete(tell);
			};
		},
		get state() {
			return roomOf(room.state);
		},
		hold: stop,
	};
}
