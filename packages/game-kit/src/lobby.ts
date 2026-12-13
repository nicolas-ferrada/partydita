// What a game's lobby gets from the app wherever the game is launched from: the room's lobby as far
// as the lobby needs it, the room's actions, its texts and game-kit's, the server's clock, what the
// game keeps on the device, Back while a layer of its own shows, and the other games by name. All of it is injected:
// a lobby looks nothing up, and never knows where it shows, a table in the plaza or anywhere else.
import type { ActionOutcome, ServerClock } from '@partydita/core';
import type { Action, ContentLocale } from '@partydita/protocol';
import type { Readable } from './context';
import type { GameMemory } from './memory';
import type { OtherGames } from './otherGames';
import type { GameTexts, GameTranslate, KitKey, KitTranslate } from './texts';

/**
 * Why a way to a public room in another language went nowhere, in game-kit's words: a public room
 * that doesn't come says only that the player is offline, asked too often, the servers are full, or
 * something else went wrong.
 */
export type GoToFailure = Extract<
	KitKey,
	'failure.offline' | 'failure.wait' | 'room.serversFull' | 'failure.unexpected'
>;

/** One of the room's members, as a lobby lists them. */
export interface LobbyMember {
	readonly id: string;
	/** Their name in this room. */
	readonly name: string;
	/** Their avatar key, or null for the initial. */
	readonly avatar: string | null;
	/**
	 * They host the room, which a public room never has: its language is theirs, and the game, its
	 * options, its start and its bots too. In a public room, anyone seated in it starts the game
	 * (`mayStart`), which the room always plays at its defaults, and the room seats its bots itself.
	 */
	readonly host: boolean;
	/** Not connected now. A bot never is. */
	readonly away: boolean;
	/** A spectator, who watches the game running until it lets them in. */
	readonly watching: boolean;
	/** The player themselves. */
	readonly you: boolean;
	readonly bot: boolean;
	/** Their profile level, or null for a bot and for one whose level the room doesn't know. */
	readonly level: number | null;
}

/** The room's bots, as it tells them in the lobby. */
export interface LobbyBots {
	/**
	 * The room has fewer bots than it may: whoever leads the lobby (`mayStart`) may add one more, but
	 * in a public room, which seats its own.
	 */
	readonly more: boolean;
	/** Bots don't play this game: they'd watch it. */
	readonly watch: boolean;
}

/** The game the room picked, by its id, and its options, in the game's own shape, for its reader. */
export interface LobbySelection {
	readonly id: string;
	readonly options: unknown;
}

/** The room's lobby as a game's lobby draws it: a snapshot, replaced whole by the next one. */
export interface LobbySnapshot {
	/** The game the room picked for its next game, this one or another, or null. */
	readonly selected: LobbySelection | null;
	/** The language of the games' words, which the host picks. */
	readonly contentLocale: ContentLocale;
	/** The languages of the games' words the host may pick from, as the build offers them. */
	readonly contentLocales: readonly ContentLocale[];
	/** The room's language never changes, as a public room's: nobody picks it, the host neither. */
	readonly localeFixed?: true;
	/**
	 * Where the room's language never changes, the way to a public room in another of
	 * `contentLocales`, for the player alone, seated or watching, where the app offers it: the app's
	 * language switches to it, and the player moves to a room in it. It settles with why none came,
	 * where none did, and never rejects. None where it doesn't.
	 */
	readonly goToLocale?: (locale: ContentLocale) => Promise<GoToFailure | undefined>;
	/**
	 * The player leads the lobby, as the room lets them (the app's rule, `mayLead`): its host may, and
	 * in a public room, which has none, anyone seated in it. They start the game, and outside a
	 * public room, they pick it, change its options, and add the room's bots and take them out. A
	 * public room always plays the normal Zapping at its defaults, so nobody changes its options
	 * there, and its lobby shows none. The room decides all the same.
	 */
	readonly mayStart: boolean;
	/**
	 * A public room, which has no host, where anyone seated starts the game, always the normal
	 * Zapping at its defaults, whose options nobody changes: who picked it, and who starts it, go
	 * unnamed, and its lobby is the game's short card alone. Its bots are its own, seated and taken
	 * out by the room itself while people come and go, so nobody adds or takes one out.
	 */
	readonly public?: true;
	/**
	 * When a public room starts the game picked by itself, on the server's clock, while it counts
	 * down to it, which can go later as people arrive: Start starts it sooner. Left out while it
	 * doesn't, as always outside a public room.
	 */
	readonly startAt?: number;
	/**
	 * While it counts down, who arrived meanwhile, by the name the room gives them,
	 * for a few seconds: the room gives each newcomer time to look around. The app tells it, and when
	 * it goes. Left out otherwise.
	 */
	readonly arrived?: string;
	/**
	 * Who's in the room, in its order, bots included. Who hosts it, where anyone does, is one of
	 * them.
	 */
	readonly members: readonly LobbyMember[];
	/** The room's bots, or null while the room tells none. */
	readonly bots: LobbyBots | null;
}

/** What heads a game's lobby: the game's name, its card's line, and whether the table recommends it. */
export interface LobbyHeading {
	readonly name: string;
	readonly line: string;
	/** The game the table recommends to start with, which says so over its name. */
	readonly recommended?: boolean;
}

export interface LobbyContext<English extends GameTexts = GameTexts> {
	/** The room's lobby, now and on every change. */
	readonly room: Readable<LobbySnapshot>;
	/**
	 * Sends one of the room's actions, such as picking the game with its options, the language of
	 * its words, a bot or the start, and settles with how it went, never with a rejection. The room
	 * decides: a refused one changed nothing.
	 */
	act(action: Action<string>): Promise<ActionOutcome>;
	/** The game's own texts, in the language on screen. */
	readonly t: GameTranslate<English>;
	/** The texts of game-kit's own pieces, such as the lobby's, for the game to hand to them. */
	readonly kit: KitTranslate;
	/**
	 * The server's clock, which the lobby's countdown to a public room's start runs on, never the
	 * device's. The app always gives it.
	 */
	readonly clock?: ServerClock;
	/** What the game keeps on this device, the same as while it runs, such as the pace last set. */
	readonly memory: GameMemory;
	/**
	 * Lets a layer of the lobby's own, such as its rules over it, take Back (Escape, a controller's B)
	 * while it shows, rather than take the player away from where the lobby shows. Returns the
	 * function that gives it up, which the layer calls as it closes.
	 */
	claimBack(onBack: () => void): () => void;
	/**
	 * Lets Start take Enter and a controller's A while nothing has the focus, as Play takes
	 * them in the plaza, until the function returned, which the lobby calls as Start can't be pressed
	 * or goes. The app always gives it.
	 */
	readonly claimStart?: (onStart: () => void) => () => void;
	/**
	 * Invites friends to the room, the platform's own way, and settles with what to say of how it
	 * went, in the language on screen, or nothing where the platform's dialog or sheet says it
	 * itself. The lobby calls it straight from a press, which a browser needs to share or copy. None
	 * where the app can't invite.
	 */
	readonly invite?: () => Promise<string>;
	/**
	 * Draws the game's picture in `target`, its card's scene whole, on its color, until the function
	 * returned: an attachment, for the lobby to show beside its name. The app always gives it.
	 */
	readonly picture?: (target: HTMLElement) => () => void;
	/**
	 * Whether the place shows the games' pictures over the lobby, the game's among them, as the strip
	 * whoever may pick the game picks from: a phone's lobby then draws no picture of its own. Read as
	 * the lobby draws it.
	 */
	readonly strip?: boolean;
	/**
	 * The game's name and its card's line, in the language on screen, which the lobby heads itself
	 * with, as the game's tile says them where it's launched from. The app always gives them.
	 */
	readonly heading?: LobbyHeading;
	/**
	 * The other games this app has, by name, the same as while the game runs, for a lobby that names
	 * them, as the games a match may play a round of. The app always gives them, as to a game.
	 */
	readonly games?: OtherGames;
}

/** A game's lobby mounted in the app. */
export interface MountedLobby {
	/** Takes the lobby away at once, as the place it shows in goes or the game starts. */
	unmount(): void;
}
