// Whether a game's lobby warns that the game would be practice, which gives no XP: bots would play
// it, and fewer people than the API's contract counts would. The people are those who'd play: here,
// not watching, and not bots. The server decides what counted: this only warns. In a public room,
// whose bots are its own, filling its table by themselves while people arrive, the line says so
// instead, kindly: nobody there chose the bots, so nobody is warned off them.
import { isPractice } from '@partydita/protocol';
import type { LobbyBots, LobbyMember, LobbySnapshot } from './lobby';
import type { KitKey } from './texts';

export function wouldBePractice(members: readonly LobbyMember[], bots: LobbyBots | null): boolean {
	// Bots would play only where the room tells its bots, and not where they'd watch the game.
	if (bots === null || bots.watch) return false;
	return isPractice({
		people: members.filter((member) => !member.bot && !member.away && !member.watching).length,
		bots: members.filter((member) => member.bot).length,
	});
}

/** What a lobby says under how many are in the room where the game would be practice. */
export type PracticeLine = Extract<KitKey, 'lobby.botsPractice' | 'lobby.botsMeanwhile'>;

/**
 * What the lobby says where the game would be practice: that it is, with no XP or coins, in a room
 * of the player's own, and in a public room that the player plays with bots while people arrive.
 * Nothing where it wouldn't be.
 */
export function practiceLine(
	lobby: Pick<LobbySnapshot, 'members' | 'bots' | 'public'>,
): PracticeLine | undefined {
	if (!wouldBePractice(lobby.members, lobby.bots)) return undefined;
	return lobby.public === true ? 'lobby.botsMeanwhile' : 'lobby.botsPractice';
}
