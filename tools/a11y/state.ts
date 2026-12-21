// A screen state the accessibility check audits, as data: what the faked server holds as the page
// opens, what the player then does, and what shows once the state is reached.
import type { Welcome } from '@partydita/protocol';
import type { Page } from 'playwright-core';
import type { MessageKey } from '../../packages/core/src/i18n/messages.ts';
import type { FakedDiscord } from './discord.ts';

/**
 * An element as screen readers name it, its role and its name, or a text on screen, by its key in
 * the app's texts.
 */
export interface Named {
	/** A button unless it says otherwise, or a text, which has no role of its own. */
	readonly role?: Parameters<Page['getByRole']>[0] | 'text';
	readonly name: MessageKey;
	/** The values of the name's parameters, such as a player's name. */
	readonly values?: Readonly<Record<string, string | number>>;
}

/** What the player does once the page opens, or what happens to them meanwhile. */
export type Step =
	/** Presses an element by its name, or the first one a CSS selector finds. */
	| { readonly press: Named | string }
	/**
	 * Takes the focus to an element, as the d-pad would, and presses a simulated controller's A on it:
	 * a press the browser doesn't count as the player's own, as a link to a new tab needs.
	 */
	| { readonly pad: Named | string }
	/** Types `text` into a field, by its name, as the player would, replacing what it held. */
	| { readonly type: { readonly into: Named | string; readonly text: string } }
	/**
	 * The room's socket sends a message, as the server would: once the room its view names, or with
	 * none, the first room, has welcomed the player in, on that room's sockets.
	 */
	| { readonly send: unknown }
	/** The room's socket closes, and every one after it closes as it opens, as with no connection. */
	| { readonly drop: true }
	/**
	 * The room's socket closes as the server closes it, with its code and reason, once the room has
	 * welcomed the player in, as where another device took the room over: one opened after it
	 * opens as before.
	 */
	| { readonly close: { readonly code: number; readonly reason: string } }
	/** The page's clock runs on by this many milliseconds at once, firing its timers on the way. */
	| { readonly later: number }
	/** Discord says this many have the Activity open now, the player among them. */
	| { readonly people: number }
	/**
	 * What scrolls an element, its nearest scrolling ancestor, goes to its end, as a player reads on
	 * to it: where a foot sticks over what scrolls, as a lobby's Start bar, it covers nothing there,
	 * which axe-core would otherwise count against what passes under it, wherever an opening left it.
	 */
	| { readonly scrollEnd: Named | string };

/** An answer of the faked server, to a method and a path. */
export interface Answer {
	readonly method: 'GET' | 'POST';
	/** The path, from the origin, without its query: under /api/, or a file of the build's. */
	readonly path: string;
	readonly status: number;
	/** Its JSON body, or none. */
	readonly body?: unknown;
	/** Never sent while the state plays, as an answer still on its way: the state shows the wait. */
	readonly held?: true;
}

/**
 * The room the page opens in, by its code in the address, or as the room the page asks for with
 * none.
 */
export interface FakedRoom {
	readonly code: string;
	readonly id: string;
	/**
	 * A room the page asks for: it opens with no room in its address, and asks for a public room, or
	 * the player's own where that's refused.
	 */
	readonly mine?: true;
	/**
	 * The server's clock, in milliseconds, as the room's socket opens: the games' fixtures put their
	 * deadlines and moments on a clock of their own.
	 */
	readonly clock: number;
	/** The room's `welcome`, whose `serverTime` the clock replaces. */
	readonly welcome: Welcome;
	/**
	 * Who streams there, where the room asks the player first, at its door: the socket's first
	 * message says so, and the `welcome` comes once they join.
	 */
	readonly door?: readonly string[];
	/**
	 * Why the room refuses the player as they come in, if it does, by its `err` code: the socket says
	 * so, then closes as refused, with the code as its reason, and no `welcome` comes.
	 */
	readonly refused?: string;
	/**
	 * The drawings a game keeps, by their blob id, as `room.blob` answers them: any other action is
	 * answered with an `ack`.
	 */
	readonly blobs?: Readonly<Record<string, string>>;
}

export interface State {
	/** Unique, for `--state`: a screen, then its part, such as `impostor/vote/audience`. */
	readonly name: string;
	/** The session the device keeps, or none. */
	readonly session: string | null;
	/** What else the device keeps, by its key in the browser's local storage. */
	readonly storage: Readonly<Record<string, string>>;
	/** The server's answers. Any other call to the API is answered 404, and listed as a problem. */
	readonly answers: readonly Answer[];
	/** The room the page opens in, or none. */
	readonly room?: FakedRoom | undefined;
	/**
	 * The other rooms the page may go to from it, each by its id: a socket opens on the one its
	 * address names, and on `room` otherwise.
	 */
	readonly rooms?: readonly FakedRoom[];
	/** Where the page opens as a Discord Activity, with Discord faked around it (discord.ts). */
	readonly discord?: FakedDiscord;
	/** The source of the link that opens the page, its address's `?from=`, where one says it. */
	readonly from?: string;
	/** What happens once the page opens, in order. */
	readonly steps: readonly Step[];
	/** What shows once the state is reached, by its name or a CSS selector: the audit waits for it. */
	readonly shows: Named | string;
	/**
	 * What opened the layer the state shows, where its last step pressed something within it, as a
	 * member's menu's "Remove", which asks in the same dialog in its place: Escape closes the menu
	 * back to the member's row. The last press otherwise.
	 */
	readonly opener?: Named | string;
}
