// The way from a public room to one in another language. A public room keeps its language, so a
// player who'd play in another goes to a public room in it, the app's language switched to it: from
// the lobby's language chip, whose press on a language goes at once, or by changing the language on
// screen while in a public room in another, which asks on a card first, "Go to a room in Spanish?",
// with "Stay" and "Go", once the room is in its lobby and while the language on screen is the one it
// names. Either looks for a room in that language while the player stays (`findPublic`), and moves
// them there, only while the room is still in its lobby: nobody moves mid-game. A refusal says why
// on the card, which offers going again, and the server's maintenance shows its screen. Never in
// streamer mode, as the start keeps streamers at home. Moving is the player's alone, so it's for
// anyone in the room, seated or in its audience. Coming from the Activity's room, home stays there.
import type { Locale, RoomConnection, RoomConnectionState, RoomSnapshot } from '@partydita/core';
import type { Readable } from '@partydita/game-kit';
import { followStay } from './followStay';
import { createStore } from './gameHost/store';
import type { Step } from './maintenance';
import type { RoomFailure, Rooms } from './rooms';
import type { StreamerMode } from './streamerMode';

/** Where the card stands: a snapshot, replaced whole by the next one. */
export type LanguageState =
	/** Not shown: nothing asked, or it waits for the room's lobby or for the language's texts. */
	| { readonly kind: 'hidden' }
	/** The card, "Go to a room in Spanish?", with "Stay" and "Go". */
	| { readonly kind: 'asking'; readonly locale: Locale }
	/** A room in that language on its way, while the player stays: "Go" is busy. */
	| { readonly kind: 'finding'; readonly locale: Locale }
	/** Why no room came, on the card, whose "Go" goes again. */
	| { readonly kind: 'failed'; readonly locale: Locale; readonly failure: RoomFailure };

/**
 * A room in another language the player wants, for this stay: whether one is on its way, whether it
 * goes quietly, as the chip's press, with no card while it looks, and why the last look found none.
 */
export interface Wish {
	readonly locale: Locale;
	readonly finding: boolean;
	readonly quiet: boolean;
	readonly failure?: RoomFailure | undefined;
}

export interface PublicLanguage extends Readable<LanguageState> {
	/** A store's subscribe: whether the lobby's chip offers the way, never in streamer mode. */
	readonly offered: { subscribe(run: (offered: boolean) => void): () => void };
	/**
	 * The chip's press on `locale`: the app's language switches to it, and a room in it is looked for
	 * while the player stays, and they go there; why not, on the card. Only in a public room's lobby.
	 */
	goTo(locale: Locale): void;
	/** The card's "Go": looks for a room again, and goes. Only where the card asks. Never rejects. */
	go(): Promise<void>;
	/** The card's "Stay": puts it away for this stay, and drops a look on its way. */
	stay(): void;
	/**
	 * The language on screen, now and on every change: a change made in a public room in another
	 * language asks, and one back to the room's puts the card away.
	 */
	shown(locale: Locale): void;
}

export interface PublicLanguageOptions {
	readonly rooms: Pick<Rooms, 'subscribe' | 'findPublic' | 'move'>;
	/** The player's streamer mode, which keeps them where they are. */
	readonly streamer: Pick<StreamerMode, 'subscribe' | 'on'>;
	/** Switches the language on screen, once its texts are there. */
	readonly setLocale: (locale: Locale) => void;
	/** A look met the server's maintenance: its screen's "Try again" runs `step`. */
	readonly onMaintenance: (step: Step) => void;
}

const HIDDEN: LanguageState = { kind: 'hidden' };

/** Whether `room` is public and in its lobby, with no game running, where a move may take the player. */
export function inPublicLobby(room: RoomSnapshot | undefined): room is RoomSnapshot {
	return room?.view.public === true && room.view.game === null;
}

/**
 * What the card shows for `wish`, in `room`, as the player's connection has it now, with `screen`
 * the language on screen: nothing out of a public room's lobby, in streamer mode, where the room is
 * in the language wished for already, while a quiet look is on its way, or until the language on
 * screen is the one the card names.
 */
export function languageCard(
	wish: Wish | undefined,
	room: RoomSnapshot | undefined,
	screen: Locale | undefined,
	streaming: boolean,
): LanguageState {
	if (wish === undefined || streaming || !inPublicLobby(room)) return HIDDEN;
	const { locale } = wish;
	if (room.view.contentLocale === locale || screen !== locale) return HIDDEN;
	if (wish.finding) return wish.quiet ? HIDDEN : { kind: 'finding', locale };
	return wish.failure
		? { kind: 'failed', locale, failure: wish.failure }
		: { kind: 'asking', locale };
}

/**
 * What a change of the language on screen to `locale` wishes for in `room`: a room in it, where the
 * room is public and in another language, and nothing otherwise.
 */
export function wishFor(room: RoomSnapshot | undefined, locale: Locale): Wish | undefined {
	if (room?.view.public !== true || room.view.contentLocale === locale) return undefined;
	return { locale, finding: false, quiet: false };
}

/** For as long as the page lives. */
export function createPublicLanguage({
	rooms,
	streamer,
	setLocale,
	onMaintenance,
}: PublicLanguageOptions): PublicLanguage {
	const card = createStore<LanguageState>(HIDDEN);
	// The stay, its room as its connection last told it, and whether the player is in it now.
	let stay: RoomConnection | undefined;
	let room: RoomSnapshot | undefined;
	let online = false;
	let screen: Locale | undefined;
	let streaming = streamer.on;
	let wish: Wish | undefined;
	// Each stay and each look get the next number: what an older one finds is dropped.
	let generation = 0;

	const see = (): void => {
		card.set(languageCard(wish, online ? room : undefined, screen, streaming));
	};

	followStay(rooms, (state: RoomConnectionState | undefined, connection) => {
		if (connection !== stay) {
			stay = connection;
			room = undefined;
			wish = undefined;
			generation += 1;
		}
		// While the room opens again, it's as it last was.
		if (state !== undefined && 'room' in state) room = state.room;
		online = state?.phase === 'in';
		see();
	});

	streamer.subscribe((on) => {
		streaming = on;
		see();
	});

	/** Looks for a room in the wish's language while the player stays, and takes them there. */
	const find = async (): Promise<void> => {
		if (wish === undefined) return;
		const mine = ++generation;
		const { locale, quiet } = wish;
		wish = { locale, finding: true, quiet };
		see();
		const found = await rooms.findPublic(locale);
		if (mine !== generation) return;
		// A game may have started, or streamer mode gone on, while it looked: the card asks again in
		// the lobby, where it may.
		if ('room' in found && online && inPublicLobby(room) && !streaming) {
			wish = undefined;
			see();
			rooms.move(found.room, 'public');
			return;
		}
		const failure = 'failure' in found ? found.failure : undefined;
		wish = { locale, finding: false, quiet: false, failure };
		if ('maintenance' in found) {
			// Looked for again only where the player still asks the same.
			onMaintenance(() => (mine === generation ? publicLanguage.go() : undefined));
		}
		see();
	};

	const publicLanguage: PublicLanguage = {
		subscribe: (run) => card.subscribe(run),
		get state() {
			return card.state;
		},
		offered: {
			subscribe: (run) => streamer.subscribe((on) => run(!on)),
		},
		goTo(locale) {
			if (streaming || wish?.finding === true || !online || !inPublicLobby(room)) return;
			setLocale(locale);
			wish = { locale, finding: false, quiet: true };
			void find();
		},
		async go() {
			const { kind } = card.state;
			if (kind !== 'asking' && kind !== 'failed') return;
			await find();
		},
		stay() {
			if (wish === undefined) return;
			wish = undefined;
			generation += 1;
			see();
		},
		shown(locale) {
			const before = screen;
			screen = locale;
			// The first is the language the page started in. A change to the language wished for already
			// is the chip's own, as its texts come, even after its look ended: the wish stays as it
			// stands. Any other drops a look on its way.
			const changed = before !== undefined && before !== locale;
			if (changed && wish?.locale !== locale) {
				wish = wishFor(room, locale);
				generation += 1;
			}
			see();
		},
	};
	return publicLanguage;
}
