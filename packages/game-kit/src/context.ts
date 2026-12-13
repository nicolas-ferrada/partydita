// What a game gets from the app while it runs: the room as far as the game needs it, its actions,
// the server's clock, its texts and game-kit's, the plaza's strip over it, Back while a layer of
// its own shows, the screen's height while it needs it, the page's sound, what it keeps on the
// device, the other games by name, sharing its result as an image, playing it again from its
// podium, and the app's card on that podium that asks whether the player plays with their family.
// All of it is injected: a game looks nothing up, and never sees the connection, the platform, the
// app's menus, the layout, the gamepad, the plaza or the audio itself.
import type { ActionOutcome, ActOptions, ServerClock } from '@partydita/core';
import type { Action, AudienceLeader, AudienceVote, Character } from '@partydita/protocol';
import type { AskAgain } from './again';
import type { FamilyCard } from './family';
import type { GameMemory } from './memory';
import type { OtherGames } from './otherGames';
import type { ShareResult } from './share';
import type { GameSound } from './sound';
import type { StripStunt } from './stunts';
import type { GameTexts, GameTranslate, KitTranslate } from './texts';

/** A seat at the game: one of the room's members who plays it. */
export interface GameSeat {
	readonly id: string;
	/** Their name in this room. */
	readonly name: string;
	/** Their avatar key, or null for the initial. */
	readonly avatar: string | null;
	/**
	 * What they wear in the plaza, for a game that draws them whole (`CharacterFigure`): the
	 * character they chose, or until they choose, the one their id gives them, as the plaza draws it.
	 */
	readonly character: Character;
	readonly bot: boolean;
	/** Not connected now: their seat stays. */
	readonly away: boolean;
}

/**
 * The room's audience as everyone in the room sees it, in the audience or not, from the room's view:
 * never who's in it, nor who voted what.
 */
export interface GameCrowd {
	/** How many people are in the audience now. */
	readonly count: number;
	/** Its top three in this room, by the points the room gave each one's own votes. */
	readonly top: readonly AudienceLeader[];
	/**
	 * Its last closed vote: whose game and on what, how many voted each option, and what the seat
	 * played. Null before the first, and while the room holds it back, as it would tell a secret.
	 */
	readonly last: AudienceVote | null;
}

/** The room as a game draws it: a snapshot, replaced whole by the next one, never changed. */
export interface GameSnapshot {
	/** The game's phase, in its own words, for its own reader. */
	readonly phase: string;
	/**
	 * When the phase closes, on the server's clock, or null. The server closes it by itself: a
	 * countdown only shows it.
	 */
	readonly deadline: number | null;
	/** The room's `step`, which an action on this phase carries (`atStep`), so that a late one is refused. */
	readonly step: number;
	/** The game's public view, the same for everyone, in its own shape, for its own reader. */
	readonly view: unknown;
	/**
	 * The player's private view, in the game's own shape, or null. Drawn only on this screen, and
	 * only to this player.
	 */
	readonly private: unknown;
	/** Who plays the game, in the room's order. */
	readonly seats: readonly GameSeat[];
	/** The player's own id. */
	readonly you: string;
	/**
	 * Who hosts the room, by id, or null, as always in a public room, which has none. The room's "End
	 * game" and a game's controls that cut someone else short, as skipping a turn, are the host's
	 * alone, and the server says no to anyone else.
	 */
	readonly host: string | null;
	/**
	 * The player may lead the room's flow, as the app's rule reads the room: its host, and in a
	 * public room, anyone seated in it, never a bot nor the audience. A game's controls that move it
	 * on past what's already over, as its podium's "Back to the lobby", are theirs, where they have a
	 * seat in it. Left out, as a game's own tests may build the room, whoever hosts it leads it, as in
	 * a room of friends.
	 */
	readonly mayLead?: boolean;
	/** The player only watches the game, until it lets them in. */
	readonly watching: boolean;
	/**
	 * The game started while the player was in the room, as the room said it did, rather than ran as
	 * they came in: its line as it starts is theirs to see. It turns true as the room says so, which
	 * can come a moment after the game's first snapshot.
	 */
	readonly started: boolean;
	/**
	 * The game plays as one round of a match, as the Zapping's, whose banner over it says which round
	 * it is and holds the match's points: the game shows neither its own count of rounds nor its
	 * points. False, or left out, for a game played on its own.
	 */
	readonly asRound?: boolean;
	/**
	 * The player's streamer mode is on, on this device, and they keep this game's secrets in the card:
	 * the secrets that would break the game if a viewer saw them go into the secret card
	 * (`SecretCard`), face down where the player puts it on their own screen, rather than where the
	 * game draws them otherwise. False, or left out, otherwise.
	 */
	readonly streamerMode?: boolean;
	/**
	 * The player is in the room's audience, which plays as one more seat: `you` is the audience's
	 * seat (`AUDIENCE_SEAT`), and `private` is the seat's private view, where the game has one, never
	 * the player's own. They make the moves a player of that seat would, on the same screen, and the
	 * room keeps their last as their vote, answering with no view of it. False, or left out, for a
	 * member of the room.
	 */
	readonly inAudience?: boolean;
	/**
	 * The room's audience as everyone sees it, for game-kit's pieces that show it, as its top on the
	 * game's end and its vote under a reveal. Left out where the screen knows nothing of it, which
	 * then shows none of it.
	 */
	readonly crowd?: GameCrowd;
	/**
	 * Whether the room is live. While it opens again, the snapshot is the room as it last was, and
	 * an action fails as offline. Coming back, a game sends again what the server may have lost
	 * with the socket.
	 */
	readonly live: boolean;
}

/** A store's subscribe and the value now, as a Svelte component reads it with `fromStore`. */
export interface Readable<Value> {
	/** Calls `run` with the value now and on every change. Returns the function that stops it. */
	subscribe(run: (value: Value) => void): () => void;
	readonly state: Value;
}

/** What the plaza's strip over the game shows. */
export interface StripState {
	/**
	 * Whether the strip shows over the game: not without the 3D plaza, nor with it hidden. Whatever
	 * it shows, the game says in 2D too.
	 */
	readonly shown: boolean;
	/**
	 * Who the strip shows at the game's table, from its left to its right, by id: those in its seats,
	 * so that the game can line its own players up under them. Empty while it doesn't show.
	 */
	readonly atTable: readonly string[];
}

/** A reaction an avatar at the table shows for a moment. */
export type StripReaction = 'surprise' | 'suspicion' | 'joy';

/** The end-of-round moment a game asks for: whom it's about, what happened, and its time. */
export interface StripMoment {
	/** Whom the camera moves in on, by id: one of those at the table. */
	readonly focus: string;
	/** What happened, in the game's own words in the language on screen: a headline. */
	readonly title: string;
	/** And a line under it. */
	readonly detail: string;
	/**
	 * When it's over by at the latest, on the server's clock: the phase's deadline, so that it ends
	 * before the phase that follows, whatever the game's pace. Null when the phase has none.
	 */
	readonly until: number | null;
	/**
	 * The stunts it plays at its table as it starts, quickened to fit in its time and ended with it.
	 * None when left out.
	 */
	readonly stunts?: readonly StripStunt[];
}

/**
 * What a game asks the avatars at its table to show, by their ids. The plaza draws them while the
 * strip shows, and nothing does while it doesn't: whatever they show, the game says in 2D too.
 */
export interface StripCues {
	/**
	 * Who points at whom, by who points. Each call replaces the one before: whoever it leaves out
	 * lowers their arm, and an empty one lowers every arm.
	 */
	point(pointing: Readonly<Record<string, string>>): void;
	/** Whose turn it is, who stands out at the table, or null for nobody's. */
	turn(id: string | null): void;
	/**
	 * Shows `reaction` on each of `ids` for a moment. A moment isn't kept: a strip that shows
	 * afterwards doesn't show it.
	 */
	react(ids: readonly string[], reaction: StripReaction): void;
	/**
	 * Plays `stunt` on those it names for a moment, no longer than a reaction: a short slapstick
	 * motion with its sound, as news the room made public comes, on every screen alike. It isn't kept,
	 * as a reaction isn't: a strip that shows afterwards doesn't show it. The app always gives it: a
	 * game that asks for none needn't call it, nor its tests build it.
	 *
	 * With `until`, when it's over by at the latest, on the server's clock, as a moment's: the
	 * phase's deadline, for a stunt asked a while after the news came, so that it never runs into the
	 * phase that follows. It's quickened to fit, as a moment's stunts are, and doesn't play with too
	 * little left to read, as a moment doesn't. Null or left out, it has no end but a reaction's.
	 */
	stunt?(stunt: StripStunt, until?: number | null): void;
	/**
	 * Plays the end-of-round moment over the game's screen, while the player looks at it: the strip
	 * grows to the whole screen as the camera moves in on `focus`, the words show over it, and it
	 * shrinks back, its stunts playing at the table meanwhile. With less motion, the words show as a
	 * card instead, its stunts still poses in the strip, and without the strip, the card alone; with
	 * too little of the phase left for either, nothing does. It's over by `until`, and sooner as
	 * the phase moves on, the player skips it or the game ends. One asked while another plays takes
	 * its place. Settles as it gives the screen back, at once when it doesn't play: what the game
	 * holds back for it, such as the scoreboard, shows then.
	 */
	moment(moment: StripMoment): Promise<void>;
}

/**
 * The plaza's strip over the game, as narrow as the game needs it: whether it shows, who it shows,
 * and the cues the game asks of it. The app draws it from the plaza; a game never imports the plaza
 * or Three.js.
 */
export interface GameStrip extends Readable<StripState>, StripCues {}

/**
 * What takes Back from the game (`GameContext.claimBack`): a layer of its own over its screen, as a
 * question or a sheet, which covers what's under it, or one of its fields while it has the focus,
 * which Back leaves, and which covers nothing, so that what's around the game, as the banner of the
 * game that plays it as a round, stays in reach while the player types. A layer when left out.
 */
export type BackClaim = 'layer' | 'field';

export interface GameContext<English extends GameTexts = GameTexts> {
	/** The room as the game draws it, now and on every change. */
	readonly room: Readable<GameSnapshot>;
	/**
	 * Sends one of the game's actions, with the `step` of the snapshot the player acted on, and
	 * settles with how it went, never with a rejection. A refused one changed nothing; one that came
	 * too late (`STALE_ERROR_CODES`) is ignored, with nothing to tell the player.
	 */
	act(action: Action<string>, options?: ActOptions): Promise<ActionOutcome>;
	/** The server's clock, which every countdown runs on, never the device's. */
	readonly clock: ServerClock;
	/** The game's own texts, in the language on screen. */
	readonly t: GameTranslate<English>;
	/** The texts of game-kit's own pieces, such as the header, for the game to hand to them. */
	readonly kit: KitTranslate;
	readonly strip: GameStrip;
	/**
	 * Lets a layer of the game's own, such as a question over its screen, take Back (Escape, a
	 * controller's B) while it shows: Back calls `onBack`, the last layer's that claimed it, rather
	 * than take the player back to the plaza. Returns the function that gives it up, which the layer
	 * calls as it closes. The app's own menus over the game still take Back first. A field the focus
	 * is in claims it as a field (`leaveOnBack`), which takes Back alike but covers nothing.
	 */
	claimBack(onBack: () => void, claim?: BackClaim): () => void;
	/**
	 * Says the game needs the screen's height for now, as while its keys or a field the phone's
	 * keyboard opens over take most of it: what the app gives it for it is the app's, and the game
	 * knows nothing of it. Returns the function that lets this ask go, once it no longer needs it; the
	 * game needs the height until every ask lets go, and a game that ends lets go of all of its own.
	 */
	claimHeight(): () => void;
	/**
	 * Plays the game's sound effects, which it names through game-kit (`soundsOf`), as the room's
	 * news comes: never ahead of it. What happens on the device itself, as the player's tap in an
	 * action game, plays at once instead, or not at all (`localSoundsOf`).
	 */
	readonly sound: GameSound;
	/** What the game keeps on this device, apart from every other game, such as the tips seen. */
	readonly memory: GameMemory;
	/**
	 * What game-kit's own pieces keep on this device, the same for every game, such as where the
	 * secret card sits, for the game to hand to them. The app always gives it: a game that draws none of
	 * them needn't read it, nor its tests build it.
	 */
	readonly kitMemory?: GameMemory;
	/**
	 * The other games this app has, by name, for a game that names them, as the game a round plays.
	 * The app always gives them: a game that names none needn't read them, nor its tests build them.
	 */
	readonly games?: OtherGames;
	/**
	 * Sharing the game's result as an image, where the app offers it: the game hands it to its frame,
	 * and game-kit's end shows "Share" under its podium, or under the night's table. Left out where
	 * the app doesn't offer it, as for a round of a match.
	 */
	readonly share?: ShareResult;
	/**
	 * "Play again" from the game's podium: asks the room for the same game again at once, with the
	 * same options, and settles with how it went. Where the room takes it from the game's end, the
	 * game hands it to its frame, and game-kit's end shows it to whoever may send it, as its way back
	 * to the lobby (`leadSeated`). Left out where the room wouldn't take it, as for a round of a
	 * match, a game the room never picks, as the night's awards, and the night's final, whose end
	 * opens the awards.
	 */
	readonly again?: AskAgain;
	/**
	 * The app's card that asks a player in a public room whether they play with their family, on
	 * the podium of a game they played: the app decides when it shows and what its presses do. The
	 * game hands it to its frame, and game-kit's end draws it after its actions while it shows. Left
	 * out where the app offers none, as for a round of a match.
	 */
	readonly family?: FamilyCard;
}
