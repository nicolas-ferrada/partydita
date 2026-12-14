// What a game the host mounts asks of the app, kept apart for each one, the room's game and each round
// it plays of another: its context, from the room's parts, its layers' claims on Back, its asks for
// the screen's height, its cues on the strip and whether it reacted there, a stunt included. Once it's
// let go, as the game ends or its round does, nothing it asks reaches anything: its claims and asks
// go, its cues clear, and its sounds, its reactions, its stunts and its moment no longer play.
import type { Locale, RoomConnection } from '@partydita/core';
import type {
	BackClaim,
	GameContext,
	GameLocales,
	GameMemory,
	GameSnapshot,
	GameSound,
	GameStrip,
	GameTexts,
	KitTranslate,
	OtherGames,
	Readable,
	StripMoment,
	StripReaction,
	StripState,
	StripStunt,
} from '@partydita/game-kit';
import type { StripCues } from '@partydita/plaza';
import { NO_CUES } from './cues';
import { gameTranslator } from './texts';

export interface ScopeOptions {
	/** The game's own texts. */
	readonly texts: GameLocales<GameTexts>;
	/** The room as the game draws it. */
	readonly room: Readable<GameSnapshot>;
	/** The room's connection, whose actions and clock the game gets as they are. */
	readonly connection: Pick<RoomConnection, 'act' | 'clock'>;
	/** The strip over the table the game is played at. */
	readonly strip: Readable<StripState>;
	/** The language on screen, which the texts follow. */
	readonly locale: () => Locale;
	/** Game-kit's own pieces' texts, the app's, in the language on screen as it switches. */
	readonly kit: KitTranslate;
	/** What the game keeps on the device, under its own name. */
	readonly memory: GameMemory;
	/** What game-kit's own pieces keep on the device, the same for every game. */
	readonly kitMemory: GameMemory;
	readonly games: OtherGames;
	/** The page's sound. */
	readonly sound: GameSound;
	/** Its claims on Back, its asks for the height or its cues changed, while it's mounted. */
	readonly changed: () => void;
	/** It was let go, with everything it held. */
	readonly gone: () => void;
	/** Shows a reaction on the strip, asked while the game is mounted. */
	readonly react: (ids: readonly string[], reaction: StripReaction) => void;
	/**
	 * Plays a stunt on the strip, asked while the game is mounted, over by `until` on the server's
	 * clock where it says.
	 */
	readonly stunt: (stunt: StripStunt, until?: number | null) => void;
	/** Plays the end-of-round moment, asked while the game is mounted. */
	readonly moment: (moment: StripMoment) => Promise<void>;
}

export interface Scope {
	/** What the game is given while it runs. */
	readonly context: GameContext;
	/** Whether the game is still mounted, and what it asks reaches anything. */
	readonly live: boolean;
	/** What Back does for the last of its layers or fields that claimed it and holds it, if any. */
	readonly back: (() => void) | undefined;
	/** Whether a layer of its own holds a claim on Back, which covers it: a field's covers nothing. */
	readonly covers: boolean;
	/** Whether an ask of its own for the screen's height holds. */
	readonly height: boolean;
	/** The cues it asks of the strip. */
	readonly cues: StripCues;
	/** Whether it showed a reaction on the strip, or played a stunt there. */
	readonly reacted: boolean;
	/**
	 * Lets the game go, as it's unmounted or fails to mount: a layer of it may never close, and
	 * mustn't keep Back, nor an ask of it the screen's height.
	 */
	letGo(): void;
}

export function createScope(options: ScopeOptions): Scope {
	const { connection, locale, sound, changed } = options;
	let live = true;
	let cues: StripCues = NO_CUES;
	let reacted = false;
	// In the order they claimed it: the last one takes Back.
	const claims: { readonly onBack: () => void; readonly claim: BackClaim }[] = [];
	const heights = new Set<object>();

	const cue = (next: StripCues): void => {
		if (!live) return;
		cues = next;
		changed();
	};

	const strip: GameStrip = {
		subscribe: options.strip.subscribe,
		get state() {
			return options.strip.state;
		},
		point: (pointing) => cue({ ...cues, pointing: { ...pointing } }),
		turn: (id) => cue({ ...cues, turn: id }),
		react(ids, reaction) {
			if (!live) return;
			reacted = true;
			options.react(ids, reaction);
		},
		stunt(stunt, until) {
			if (!live) return;
			reacted = true;
			options.stunt(stunt, until);
		},
		moment: (moment) => (live ? options.moment(moment) : Promise.resolve()),
	};

	const context: GameContext = {
		room: options.room,
		act: (action, settings) => connection.act(action, settings),
		clock: connection.clock,
		t: gameTranslator(options.texts, locale),
		kit: options.kit,
		strip,
		claimBack(onBack, claim = 'layer') {
			// Its own entry, so that claiming with the same function twice gives up only one of them.
			const entry = { onBack, claim };
			if (live) {
				claims.push(entry);
				changed();
			}
			return () => {
				const index = claims.indexOf(entry);
				if (index < 0) return;
				claims.splice(index, 1);
				changed();
			};
		},
		claimHeight() {
			// Its own entry, so that each ask lets go of itself alone, however often.
			const ask = {};
			if (live) {
				heights.add(ask);
				changed();
			}
			return () => {
				if (heights.delete(ask)) changed();
			};
		},
		memory: options.memory,
		kitMemory: options.kitMemory,
		games: options.games,
		sound: {
			load: (urls) => sound.load(urls),
			// A game that ended plays nothing more, its exit included.
			play: (url, gain) => {
				if (live) sound.play(url, gain);
			},
			playNow: (url, gain, rate) => {
				if (live) sound.playNow?.(url, gain, rate);
			},
		},
	};

	return {
		context,
		get live() {
			return live;
		},
		get back() {
			return claims[claims.length - 1]?.onBack;
		},
		get covers() {
			return claims.some(({ claim }) => claim === 'layer');
		},
		get height() {
			return heights.size > 0;
		},
		get cues() {
			return cues;
		},
		get reacted() {
			return reacted;
		},
		letGo() {
			if (!live) return;
			live = false;
			claims.length = 0;
			heights.clear();
			cues = NO_CUES;
			options.gone();
		},
	};
}
