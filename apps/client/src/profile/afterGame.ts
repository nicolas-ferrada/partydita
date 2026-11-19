// The card after a game, kept on its clock: the news each message of the stay's room brings, each
// piece starting the clock again for as long as the card then stays, until it runs out, a press
// closes it, a game starts or the stay changes. News that raised the player's level renews their
// session once, since the session carries the level: the bar's ring and level and the next room show
// it then; and news of what the player's game gave them goes to the account's shop, which asks for
// their coins again where it gave some, for the bar to show.
import type { RoomConnection, Session, Timers } from '@partydita/core';
import type { Readable } from '@partydita/game-kit';
import type { ServerMessage } from '@partydita/protocol';
import { followStay } from '../followStay';
import { createStore } from '../gameHost/store';
import type { GestureShop } from '../gestureShop';
import type { Rooms } from '../rooms';
import {
	heardIn,
	NO_NEWS,
	raisedLevel,
	showsFor,
	withNews,
	type AfterGameNews,
} from './afterGameNews';

/** The card's news, or null while it's closed, and the way to close it. */
export interface AfterGame extends Readable<AfterGameNews | null> {
	/** Closes the card, as a press on it does. */
	close(): void;
}

export interface AfterGameOptions {
	/** The stay the player is in, if any, whose room's news the card shows. */
	readonly rooms: Pick<Rooms, 'subscribe'>;
	/** The player's session, renewed after a level up. */
	readonly session: Pick<Session, 'renew'>;
	/** The account's shop, told what the player's game gave them, for the coins it gave. */
	readonly shop: Pick<GestureShop, 'earned'>;
	readonly timers: Timers;
}

/** For as long as the page lives. */
export function followAfterGame({ rooms, session, shop, timers }: AfterGameOptions): AfterGame {
	const card = createStore<AfterGameNews | null>(null);
	let clock: number | undefined;

	const close = (): void => {
		if (clock !== undefined) timers.clearTimeout(clock);
		clock = undefined;
		card.set(null);
	};

	const hear = (connection: RoomConnection, message: ServerMessage): void => {
		const now = connection.state;
		for (const heard of heardIn(message, 'room' in now ? now.room : undefined)) {
			if (heard.kind === 'start') {
				close();
				continue;
			}
			if (heard.kind === 'mine') {
				// One renewal for each such news, never tried again: a failure leaves the level the
				// session had, and the room's view still shows the new one.
				if (raisedLevel(heard.progress)) session.renew().catch(() => {});
				shop.earned(heard.progress);
			}
			const news = withNews(card.state ?? NO_NEWS, heard);
			card.set(news);
			if (clock !== undefined) timers.clearTimeout(clock);
			clock = timers.setTimeout(close, showsFor(news));
		}
	};

	let heardFrom: { readonly connection: RoomConnection; readonly stop: () => void } | undefined;
	followStay(rooms, (_state, connection) => {
		if (heardFrom?.connection === connection) return;
		heardFrom?.stop();
		heardFrom = undefined;
		close();
		if (connection) {
			heardFrom = {
				connection,
				stop: connection.onMessage((message) => hear(connection, message)),
			};
		}
	});

	return {
		subscribe: (run) => card.subscribe(run),
		get state() {
			return card.state;
		},
		close,
	};
}
