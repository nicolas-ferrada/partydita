// The account's shop, whose coins the bar's Profile shows, and which the gestures' sheet and the Shop
// both read and buy with, so that they never disagree: asked for once the player may play, and as the
// sheet opens where it couldn't come then, and kept; replaced as the Shop loads the account or a
// purchase leaves it, the Shop's or the sheet's; and asked for again where a purchase found it out of
// date, after a game or the Daily Trivia gave the player coins, and once the room refuses a gesture
// the shop said was the player's, which the sheet then says as it opens again. Another player, or
// none, forgets it. Without it, as while it comes, where it couldn't, or from a server that sells
// nothing, the bar shows no coins, every gesture goes out, and the room refuses what isn't the
// player's. Which gesture is locked is `gestureLock.ts`'s to say.
import type { Session } from '@partydita/core';
import type { Readable } from '@partydita/game-kit';
import type { Progress, Shop } from '@partydita/protocol';
import { buy, loadMe, type Bought } from './account';
import { createStore } from './gameHost/store';
import type { ReadyToPlay } from './readyToPlay';

export interface GestureShopState {
	/** The account's shop, once it came: none until then, nor from a server that sells nothing. */
	readonly shop: Shop | undefined;
	/** The room refused a gesture the shop said was the player's: the sheet says why. */
	readonly refused: boolean;
}

export interface GestureShop extends Readable<GestureShopState> {
	/** As the sheet opens: asks for the shop where none came yet, one ask at a time. */
	want(): void;
	/** The shop as the server last said it, as the Shop loads it with the account. */
	replace(shop: Shop | undefined): void;
	/**
	 * Buys an item, a piece or a gesture, with the player's coins: the shop the server answers
	 * replaces the one kept, and one out of date is asked for again.
	 */
	buy(item: string): Promise<Bought>;
	/** What a game or the Daily Trivia gave the player: where it gave coins, asks for the shop again. */
	earned(progress: Pick<Progress, 'coins'>): void;
	/** The room refused a gesture as not the player's: asks for the shop again, and says why. */
	refuse(): void;
	/** The sheet closed, having said why. */
	told(): void;
}

const NONE: GestureShopState = { shop: undefined, refused: false };

export function createGestureShop(
	session: Pick<Session, 'subscribe' | 'send'>,
	ready: Pick<ReadyToPlay, 'subscribe'>,
): GestureShop {
	const store = createStore(NONE, (a, b) => a.shop === b.shop && a.refused === b.refused);
	const set = (change: Partial<GestureShopState>): void => store.set({ ...store.state, ...change });
	// Whether the shop came, an empty one from a server that sells nothing included.
	let came = false;
	let asking = false;
	// Each ask and each replacement, so that an answer that comes after a newer shop shows nothing.
	let turn = 0;
	// Whose shop it is: the signed-in player's id.
	let whose: string | undefined;

	const ask = async (): Promise<void> => {
		const mine = ++turn;
		asking = true;
		const loaded = await loadMe(session);
		if (mine !== turn) return;
		asking = false;
		// A failure, the maintenance screen's included, leaves what came before: where none did, the
		// sheet's next opening asks again, the gestures go out meanwhile, and the room refuses what
		// isn't the player's.
		if (loaded.kind !== 'loaded') return;
		came = true;
		set({ shop: loaded.me.cosmetics });
	};

	const replace = (shop: Shop | undefined): void => {
		turn++;
		asking = false;
		came = true;
		set({ shop });
	};

	const purchase = async (item: string): Promise<Bought> => {
		const mine = whose;
		const answer = await buy(session, item);
		// Another player's by now, or none: their shop is theirs to ask for.
		if (whose !== mine) return answer;
		if (answer.kind === 'bought') replace(answer.shop);
		else if (answer.kind === 'stale') void ask();
		return answer;
	};

	const want = (): void => {
		if (whose !== undefined && !came && !asking) void ask();
	};

	// Whether the player may play. A new player may tell it before the session tells the shop who
	// they are: the session's turn asks then.
	let may = false;
	session.subscribe((now) => {
		const id = now?.user.id;
		if (id === whose) return;
		whose = id;
		turn++;
		came = asking = false;
		store.set(NONE);
		if (may) want();
	});
	ready.subscribe((now) => {
		may = now;
		if (now) want();
	});

	return {
		subscribe: store.subscribe,
		get state() {
			return store.state;
		},
		want,
		replace,
		buy: purchase,
		earned({ coins }) {
			if (coins && whose !== undefined) void ask();
		},
		refuse() {
			set({ refused: true });
			if (whose !== undefined) void ask();
		},
		told() {
			set({ refused: false });
		},
	};
}
