// The news the card after a game shows, as the room's messages bring it: what the player's last game
// gave them, as the server sent it, and who else in the room went up a level, by the room's name for
// them; gathered as it comes, with how long the card stays after its latest, as the production
// client's. A game starting closes it.
import type { RoomSnapshot } from '@partydita/core';
import {
	hasCard,
	readRoomEvent,
	type KnownRoomEvent,
	type ProgressMessage,
	type RoomEvent,
	type ServerMessage,
} from '@partydita/protocol';

/**
 * How long the card stays after its latest news, in milliseconds, with the player's level up or an
 * achievement of theirs on it.
 */
export const LONG_NEWS_MS = 7_000;

/** How long it stays otherwise. */
export const SHORT_NEWS_MS = 5_000;

/** Someone else who went up a level, by the name the room shows for them. */
export interface LevelUp {
	readonly id: string;
	readonly name: string;
	/** Their level now, as the room's news said it. */
	readonly level: number;
}

/** What the card shows: a snapshot, replaced whole by the next one. */
export interface AfterGameNews {
	/** What the player's last game gave them, as the server sent it, or null. */
	readonly mine: ProgressMessage | null;
	/** Who else went up a level, in the order the room said so, one line for them all. */
	readonly others: readonly LevelUp[];
}

/** A card with nothing on it yet. */
export const NO_NEWS: AfterGameNews = { mine: null, others: [] };

/** One piece of news for the card. */
export type Heard =
	| { readonly kind: 'mine'; readonly progress: ProgressMessage }
	| { readonly kind: 'other'; readonly levelUp: LevelUp }
	/** A game started: the card closes. */
	| { readonly kind: 'start' };

const START: Heard = { kind: 'start' };

/**
 * What a room's message brings to the card, in its order: what the player's game gave them, and from
 * the room's events, others' level ups and a game starting. The player's own level up is left out,
 * since what their game gave them says it, and so is one of anyone the room no longer holds.
 */
export function heardIn(message: ServerMessage, room: RoomSnapshot | undefined): readonly Heard[] {
	if (message.t === 'progress') return [{ kind: 'mine', progress: message }];
	if (message.t !== 'state' && message.t !== 'fx') return [];
	return message.events.flatMap((event) => heardOf(event, room));
}

function heardOf(event: RoomEvent, room: RoomSnapshot | undefined): readonly Heard[] {
	let read: KnownRoomEvent | null;
	try {
		read = readRoomEvent(event);
	} catch {
		// Off the API's shape: the room's view still holds, and the card goes without it.
		return [];
	}
	if (read?.type === 'game_started') return [START];
	if (read?.type !== 'level_up' || room === undefined) return [];
	const { id, level } = read.data;
	const player = room.view.players.find((one) => one.id === id);
	if (id === room.you || player === undefined || !hasCard(id)) return [];
	return [{ kind: 'other', levelUp: { id, name: player.name, level } }];
}

/** The card's news with another piece: the player's latest game, or one more level up. */
export function withNews(
	news: AfterGameNews,
	heard: Exclude<Heard, { readonly kind: 'start' }>,
): AfterGameNews {
	if (heard.kind === 'mine') return { ...news, mine: heard.progress };
	const { levelUp } = heard;
	const at = news.others.findIndex(({ id }) => id === levelUp.id);
	const others =
		at === -1 ? [...news.others, levelUp] : news.others.map((one, i) => (i === at ? levelUp : one));
	return { ...news, others };
}

/** Whether the game raised the player's level, as the levels before and after it say. */
export function raisedLevel(progress: Pick<ProgressMessage, 'level' | 'levelFrom'>): boolean {
	return progress.level > progress.levelFrom;
}

/** How long the card stays after its latest news, by what it shows. */
export function showsFor({ mine }: AfterGameNews): number {
	return mine !== null && (raisedLevel(mine) || mine.unlocked.length > 0)
		? LONG_NEWS_MS
		: SHORT_NEWS_MS;
}
