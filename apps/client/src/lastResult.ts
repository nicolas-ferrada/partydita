// The last game's result, as the room's panel tells it back in the lobby, from the room's view: which
// game, by its name in the player's language, and who won, as the game's podium named them, those
// who left included, by the names the room kept for them. Never worked out from the points, since a
// game may break a tie or leave out one who left. A result the room kept from before the API named
// winners says who had the most points instead, as the server counted them.
import type { MessageKey, RoomSnapshot } from '@partydita/core';
import type { GameName } from '@partydita/game-kit';
import { namesList } from '@partydita/game-kit/names';
import { standingsOf } from '@partydita/game-kit/standings';
import { AUDIENCE_SEAT } from '@partydita/protocol';
import type { I18n } from '@partydita/ui';
import { gameEntry, type GameRegistry } from './gameHost/registry';

/** Someone in the result: by their name, or, with none, by a text that says who. */
export type Who =
	| { readonly name: string; readonly you: boolean }
	| { readonly text: Extract<MessageKey, 'scoreboard.audience' | 'scoreboard.gone'> };

/** What the result says besides the game. */
export type Outcome =
	/** Who won, as the game's podium named them, in the server's order. */
	| { readonly kind: 'won'; readonly who: readonly Who[] }
	/** Nobody won, though points were kept. */
	| { readonly kind: 'nobody' }
	/** The host ended the game, and no points were kept. */
	| { readonly kind: 'ended' }
	/**
	 * From a result that names no winners: who had the most points, tied ones in the room's order,
	 * and how many.
	 */
	| { readonly kind: 'top'; readonly who: readonly Who[]; readonly points: number }
	/** From a result that names no winners: nobody scored. */
	| { readonly kind: 'none' };

export interface LastResultLine {
	/** Its name, or null for a game this app doesn't have. */
	readonly game: GameName | null;
	/** Null for a game whose end names no winners, as the night's awards: only the game is said. */
	readonly outcome: Outcome | null;
}

/** The last game's result, back in the lobby, or none: while a game runs, or before any ended. */
export function lastResultOf(
	room: RoomSnapshot | undefined,
	games: GameRegistry,
): LastResultLine | undefined {
	const last = room?.view.lastResult;
	if (!room || !last || room.view.game) return undefined;
	const entry = gameEntry(games, last.gameId);
	const game = entry?.name ?? null;
	if (entry?.namesWinners === false) return { game, outcome: null };
	const { players } = room.view;
	const whoIs = (id: string): Who => whoOf(room, last.names, id);
	const { winners } = last;
	if (winners !== undefined) {
		if (winners.length > 0) return { game, outcome: { kind: 'won', who: winners.map(whoIs) } };
		// The room's view keeps no points when the host ended the game, from the podium too.
		const ended = Object.keys(last.scores).length === 0;
		return { game, outcome: { kind: ended ? 'ended' : 'nobody' } };
	}
	const standings = standingsOf(
		last.scores,
		players.map(({ id }) => id),
	);
	const [first] = standings;
	// The room's view keeps no points when the host ended the game.
	if (!first) return { game, outcome: { kind: 'ended' } };
	if (first.total <= 0) return { game, outcome: { kind: 'none' } };
	const who = standings.filter(({ place }) => place === 1).map(({ id }) => whoIs(id));
	return { game, outcome: { kind: 'top', who, points: first.total } };
}

/**
 * Who `id` is in `room`: a member by the room's name for them, one who left by the name `names`
 * kept, the audience's seat as such, and anyone else as one who left.
 */
export function whoOf(
	room: RoomSnapshot,
	names: Readonly<Record<string, string>> | undefined,
	id: string,
): Who {
	const name = room.view.players.find((player) => player.id === id)?.name ?? ownName(names, id);
	if (name !== undefined) return { name, you: id === room.you };
	return { text: id === AUDIENCE_SEAT ? 'scoreboard.audience' : 'scoreboard.gone' };
}

/** A name the room kept for one who left, by their id: only its own keys. */
function ownName(names: Readonly<Record<string, string>> | undefined, id: string) {
	return names && Object.prototype.hasOwnProperty.call(names, id) ? names[id] : undefined;
}

/** Who someone is, in the language on screen, with "(you)" for the player. */
export function sayWho(i18n: Pick<I18n, 't'>, who: Who): string {
	if ('text' in who) return i18n.t(who.text);
	return who.you ? i18n.t('room.lastYou', { name: who.name }) : who.name;
}

/**
 * What the result says besides the game, in the language on screen, or nothing for a game whose end
 * names no winners. Several winners are joined as a game's podium joins them.
 */
export function sayOutcome(i18n: Pick<I18n, 't'>, outcome: Outcome | null): string {
	if (outcome === null) return '';
	const say = (who: Who) => sayWho(i18n, who);
	switch (outcome.kind) {
		case 'won': {
			const names = namesList(outcome.who.map(say), i18n.t('room.lastAnd'));
			return i18n.t(outcome.who.length === 1 ? 'room.lastWonOne' : 'room.lastWonMany', { names });
		}
		case 'nobody':
			return i18n.t('room.lastNobody');
		case 'ended':
			return i18n.t('room.lastEnded');
		case 'top':
			return i18n.t('room.lastTop', {
				names: outcome.who.map(say).join(', '),
				points: outcome.points,
			});
		case 'none':
			return i18n.t('room.lastNone');
	}
}
