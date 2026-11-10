// Who's in the room, as its panel lists them: the room's view in its own order, each member with
// whether they host it, are away, only watch the game running, are a bot or are the player
// themselves, their level, and whether they stream, from the view and who is online. And whether the player is one of
// them at all.
import type { MessageKey, RoomSnapshot } from '@partydita/core';

/** A member as the panel shows them. */
export interface Member {
	readonly id: string;
	/** Their name in this room. */
	readonly name: string;
	/** Their avatar key, or null for the initial. */
	readonly avatar: string | null;
	readonly host: boolean;
	/** Not connected now. */
	readonly away: boolean;
	/** A spectator: they watch the game running until it lets them in. */
	readonly watching: boolean;
	/** The player themselves. */
	readonly you: boolean;
	/** A bot: no one reports it, takes it out or hands it the host's role. */
	readonly bot: boolean;
	/** Their profile level, or null for a bot and for one whose level the room doesn't know. */
	readonly level: number | null;
	/**
	 * They stream, as the room's view says: their streamer mode is on, or their OBS is on air. It
	 * makes the room live.
	 */
	readonly live: boolean;
}

// The platform the room's view names a bot by, where it names a player's.
const BOT = 'bot';

/**
 * The room's members, in the room's order, players and spectators alike. A bot is never away: only
 * people connect. Nor has it a level: only people have a profile.
 */
export function membersOf(room: RoomSnapshot): readonly Member[] {
	const online = new Set(room.online);
	return room.view.players.map((player) => {
		const bot = player.platform === BOT;
		return {
			id: player.id,
			name: player.name,
			avatar: player.avatar,
			host: player.id === room.view.hostId,
			away: !bot && !online.has(player.id),
			watching: player.role === 'spectator',
			you: player.id === room.you,
			bot,
			level: bot ? null : player.level,
			live: player.live === true,
		};
	});
}

/**
 * Whether the player is one of the room's members. A socket the room put in its audience, as when
 * it's full, isn't, nor is a stream screen: neither walks in the room nor acts on its members.
 */
export function isMember(room: RoomSnapshot): boolean {
	return room.audience === undefined && room.watch === undefined;
}

/** What a member's row says under their name, in words, so that no mark is told by its look alone. */
export type Tag = Extract<
	MessageKey,
	'member.you' | 'member.host' | 'member.bot' | 'member.away' | 'member.watching'
>;

export function tagsOf(member: Member): readonly Tag[] {
	const tags: Tag[] = [];
	if (member.you) tags.push('member.you');
	if (member.host) tags.push('member.host');
	if (member.bot) tags.push('member.bot');
	if (member.watching) tags.push('member.watching');
	if (member.away) tags.push('member.away');
	return tags;
}
