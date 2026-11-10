// Whether a game's lobby warns that the game would be practice, which gives no XP: bots would play
// it, and fewer people than the API's contract counts would. The people are those who'd play: here,
// not watching, and not bots. The server decides what counted: this only warns.
import { isPractice } from '@partydita/protocol';
import type { LobbyBots, LobbyMember } from './lobby';

export function wouldBePractice(members: readonly LobbyMember[], bots: LobbyBots | null): boolean {
	// Bots would play only where the room tells its bots, and not where they'd watch the game.
	if (bots === null || bots.watch) return false;
	return isPractice({
		people: members.filter((member) => !member.bot && !member.away && !member.watching).length,
		bots: members.filter((member) => member.bot).length,
	});
}
