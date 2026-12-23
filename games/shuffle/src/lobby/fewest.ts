// How many players the Zapping's lobby waits for with the games on, as the API's contract counts
// them: as many as two of those games need, by each game's fewest, since with fewer its wheel would
// bring the one game that fits every round, or none. And how many would play it now: the people
// here and not watching, with the bots, where bots play it. Only for what the lobby says before
// "Start": whether it can start is the server's answer.
import { GAME_MIN_PLAYERS, readGameId } from '@partydita/protocol';
import type { LobbySnapshot } from '@partydita/game-kit';

/** The fewest players the Zapping starts with, with `chosen` on. */
export function fewestPlayers(chosen: readonly string[]): number {
	const least = GAME_MIN_PLAYERS.shuffle;
	const fewest = chosen
		.map((id) => {
			const game = readGameId(id);
			return game === null ? least : GAME_MIN_PLAYERS[game];
		})
		.sort((a, b) => a - b);
	return Math.max(least, fewest[1] ?? least);
}

/** How many would play the Zapping if it started now. */
export function playersOf(lobby: Pick<LobbySnapshot, 'members' | 'bots'>): number {
	const botsPlay = lobby.bots?.watch !== true;
	return lobby.members.filter(
		(member) => !member.away && !member.watching && (botsPlay || !member.bot),
	).length;
}
