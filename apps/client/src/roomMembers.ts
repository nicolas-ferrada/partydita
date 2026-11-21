// Who's in the room, as its panel lists them: the room's view in its own order, each member with
// whether they host it, are away, only watch the game running, are a bot or are the player
// themselves, their level, whether they stream and whether they're on Partydita's team, from the
// view and who is online. And whether the player is one of them at all.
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
	/** They stream, as the room's view says: their streamer mode is on. It makes the room live. */
	readonly live: boolean;
	/** They're on Partydita's team, as the room's view says: never worked out here. */
	readonly team: boolean;
}

/** The platform the room's view names a bot by, where it names a player's. */
export const BOT = 'bot';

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
			team: player.team === true,
		};
	});
}

/**
 * Whether the player is one of the room's members. A socket the room put in its audience, as when
 * it's full, isn't: it neither walks in the room nor acts on its members.
 */
export function isMember(room: RoomSnapshot): boolean {
	return room.audience === undefined;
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

/** Where a member is, as their row says it after their tags, in the 2D plaza's words. */
export type Where = Extract<MessageKey, 'plaza.atTable' | 'plaza.about'>;

/**
 * Where `member` is, as the plaza has them: `seated` at its table or about it, or `undefined` where
 * it doesn't know, as in the room's audience, which the room passes no walks. Nothing for one who's
 * away or only watches the game running, whose tags say where they are.
 */
export function whereOf(member: Member, seated: boolean | undefined): Where | undefined {
	if (seated === undefined || member.away || member.watching) return undefined;
	return seated ? 'plaza.atTable' : 'plaza.about';
}

/** What a member's row says under their name: their tags, then where they are. */
export function statusOf(member: Member, seated: boolean | undefined): readonly (Tag | Where)[] {
	const where = whereOf(member, seated);
	return where === undefined ? tagsOf(member) : [...tagsOf(member), where];
}
