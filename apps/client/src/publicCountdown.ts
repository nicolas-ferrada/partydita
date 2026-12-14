// A public room's countdown to start the game picked by itself, as the plaza shows it, and its
// lobby's arrival line: while the room's view counts it (`startAt`), when it starts, on the server's
// clock, read from every view, since the room gives each newcomer time to look around and so starts
// it later as they come; which game; and for a few seconds, who arrived meanwhile: someone in the
// view the last one didn't have, neither a bot nor the player. The server decides when, and starts
// the game: the app only shows it. It follows one stay at a time.
import type { RoomConnection, RoomSnapshot, ServerClock, Timers } from '@partydita/core';
import type { GameName, Readable } from '@partydita/game-kit';
import { steadySeconds } from '@partydita/game-kit/countdown';
import type { I18n } from '@partydita/ui';
import { followStay } from './followStay';
import { gameNameOf, type GameRegistry } from './gameHost/registry';
import { createStore } from './gameHost/store';
import { BOT } from './roomMembers';
import type { Rooms } from './rooms';

/** How long "Beto arrived" shows: long enough to read a name. */
export const ARRIVAL_MS = 4_000;

/** The countdown's last seconds, which the plaza shows big before the room starts the game. */
export const LAST_SECONDS = 3;

/** A public room counting down to start the game picked by itself. */
export interface PublicCountdown {
	/** When the room starts it, on the server's clock in ms. */
	readonly startAt: number;
	/** The server's clock, which its seconds count on. */
	readonly clock: ServerClock;
	/** The game picked, its name in every language, or null for one this app doesn't have. */
	readonly game: GameName | null;
	/** Who arrived while it counts, by the name the room gives them, while that line shows. */
	readonly arrived?: string;
}

export interface CountdownOptions {
	/** The stay the player is in, if any. */
	readonly rooms: Pick<Rooms, 'subscribe'>;
	/** The games this app has, which the game picked is named by. */
	readonly registry: GameRegistry;
	readonly timers: Timers;
}

/**
 * Who arrived in `after`, a room counting down, since `before`, the stay's last view of it, by the
 * name the room gives them: someone `before` didn't have, neither a bot, which the room seats by
 * itself, nor the player; the last of them where several came at once, as a move brings them. Their
 * coming may have started the countdown or put it later, or not, at its longest. Nothing where it
 * doesn't count, nor with no view before, as the player comes in. Whoever reloads or comes back
 * from away is in the last view already, as the room lists its members connected or not.
 */
export function arrivedAs(
	before: RoomSnapshot | undefined,
	after: RoomSnapshot,
): string | undefined {
	if (before === undefined || after.view.startAt === undefined) return undefined;
	const known = new Set(before.view.players.map(({ id }) => id));
	let name: string | undefined;
	// The last one, in a loop rather than findLast, which an old iPhone's Safari lacks.
	for (const player of after.view.players) {
		if (!known.has(player.id) && player.platform !== BOT && player.id !== after.you) {
			name = player.name;
		}
	}
	return name;
}

/**
 * What the plaza says over Play while it counts, "Zapping in 15 s", its seconds two digits wide, so
 * that nothing moves as they go from 10 to 9; for a game this app doesn't have, the lobby's words.
 */
export function countdownText(
	i18n: Pick<I18n, 'locale' | 't'>,
	game: GameName | null,
	seconds: number,
): string {
	const steady = steadySeconds(seconds);
	return game === null
		? i18n.t('kit.nextIn', { seconds: steady })
		: i18n.t('bar.startsIn', { game: game[i18n.locale], seconds: steady });
}

/**
 * What the countdown's last seconds show big: each second from `LAST_SECONDS` down to 1, then "Go!"
 * until the room starts the game; nothing before them, nor before the server's clock is known.
 */
export function lastSecond(seconds: number | null): number | 'go' | undefined {
	if (seconds === null || seconds > LAST_SECONDS) return undefined;
	return seconds > 0 ? seconds : 'go';
}

/** What the big disc says for one of the last seconds: the second, or "Go!" in the language on screen. */
export function lastSecondText(i18n: Pick<I18n, 't'>, last: number | 'go'): string | number {
	return last === 'go' ? i18n.t('bar.go') : last;
}

const sameCountdown = (a: PublicCountdown | null, b: PublicCountdown | null): boolean =>
	a === b ||
	(a !== null &&
		b !== null &&
		a.startAt === b.startAt &&
		a.clock === b.clock &&
		a.game === b.game &&
		a.arrived === b.arrived);

/**
 * The stay's room's countdown while it counts, or null, its start as the room's last view says it,
 * with who arrived meanwhile for `ARRIVAL_MS`, or until it stops counting. For as long as the page
 * lives.
 */
export function followCountdown({
	rooms,
	registry,
	timers,
}: CountdownOptions): Readable<PublicCountdown | null> {
	const countdown = createStore<PublicCountdown | null>(null, sameCountdown);
	let stay: RoomConnection | undefined;
	// The room the stay last showed, which the next one's countdown is told against.
	let seen: RoomSnapshot | undefined;
	let arrived: string | undefined;
	let fading: number | undefined;

	const forget = (): void => {
		if (fading !== undefined) timers.clearTimeout(fading);
		fading = undefined;
		arrived = undefined;
	};

	const tell = (): void => {
		const startAt = seen?.view.startAt;
		if (stay === undefined || seen === undefined || startAt === undefined) {
			forget();
			countdown.set(null);
			return;
		}
		const picked = seen.view.selectedGame;
		countdown.set({
			startAt,
			clock: stay.clock,
			game: picked === null ? null : gameNameOf(registry, picked.id),
			...(arrived === undefined ? {} : { arrived }),
		});
	};

	followStay(rooms, (state, connection) => {
		if (connection !== stay) {
			stay = connection;
			seen = undefined;
			forget();
		}
		// While the room opens again, it's as it last was; at its door or out of it, nothing counts.
		const room = state !== undefined && 'room' in state ? state.room : undefined;
		const name = room && arrivedAs(seen, room);
		seen = room;
		if (name !== undefined) {
			forget();
			arrived = name;
			fading = timers.setTimeout(() => {
				fading = undefined;
				arrived = undefined;
				tell();
			}, ARRIVAL_MS);
		}
		tell();
	});

	return {
		subscribe: (run) => countdown.subscribe(run),
		get state() {
			return countdown.state;
		},
	};
}
