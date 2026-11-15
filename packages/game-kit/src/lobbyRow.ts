// Who's in the room as a game's lobby puts them in the table's row on a computer: a chip for each
// member, bots included, in the room's order, the player's own marked, with their level where the
// room knows it, the host's crown, and a note for a bot and for one who watches, in game-kit's
// words. It decides nothing: it reads the room's lobby.
import type { LobbyMember } from './lobby';
import { chipOf, type TableChip } from './table';
import type { KitTranslate } from './texts';

export function lobbyChips(kit: KitTranslate, members: readonly LobbyMember[]): TableChip[] {
	return members.map((member) => {
		const { id, name, avatar, bot, away } = member;
		const notes = [
			bot ? kit('member.bot') : null,
			member.watching ? kit('member.watching') : null,
		].filter((note) => note !== null);
		return {
			...chipOf({ id, name, avatar, bot, away }, member.you),
			value: member.level === null ? null : { level: member.level },
			host: member.host,
			note: notes.length > 0 ? notes.join(', ') : null,
		};
	});
}
