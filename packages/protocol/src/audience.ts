// The room's audience as its view shows it to everyone in the room, whether the door that's on
// closes with the room's stream, and how long the host's invitation to someone in it lasts.
import { arrayOf, nullable, number, object, oneOf, string, type Reader } from './parse';

/** One of the audience's top three in this room, by points. */
export interface AudienceLeader {
	readonly id: string;
	readonly name: string;
	readonly points: number;
}

/**
 * The audience's last closed vote: the game's, under the key the game gives the thing voted on, how
 * many voted each option, and what the audience's seat played. Never who voted what.
 */
export interface AudienceVote {
	/**
	 * The game's id, `shuffle` for a vote in a Zapping's round, whose key also names the round
	 * (`shuffleRoundVoteKey`).
	 */
	readonly game: string;
	/** What was voted on, in the game's own words. */
	readonly key: string;
	/** How many voted each option, by the option's index. */
	readonly counts: readonly number[];
	/** What the seat played. */
	readonly value: number;
}

/** The seat the host offered someone in the audience: to whom, and when. */
export interface AudienceInvite {
	readonly id: string;
	readonly name: string;
	/** When the host made it, on the server's clock in ms. It lasts `AUDIENCE_INVITE_MS`. */
	readonly at: number;
}

/** Someone in the audience who asked to play. */
export interface RaisedHand {
	readonly id: string;
	readonly name: string;
	/** Their avatar key, or null for the initial. */
	readonly avatar: string | null;
}

/**
 * The room's audience, as everyone in the room sees it. While someone streams, a name in it the
 * stream would show is replaced by a stand-in such as "Audience 1".
 */
export interface RoomAudience {
	readonly top: readonly AudienceLeader[];
	/** Null before the first vote, and while showing it would tell a secret of the running game. */
	readonly last: AudienceVote | null;
	/** The invitation the host made, or null. */
	readonly invite: AudienceInvite | null;
	/** The host's door option: newcomers join the audience even where there are free places. */
	readonly first: boolean;
	/** How many people are in the audience now. */
	readonly count: number;
	/** Those who asked to play, first come first. */
	readonly hands: readonly RaisedHand[];
	/** The places the host can give now, as the room counts them. */
	readonly seats: number;
	/**
	 * The host gives the places now, so taking one (`takeSeat`) is refused with `host_picks`, and
	 * someone in the audience raises a hand instead. False where whoever is in the audience takes a
	 * free one. The room says it as it changes, with the door option, a stream and who's here: it's
	 * never worked out here.
	 */
	readonly hostPicks: boolean;
	/**
	 * The door option that's on is the one the room turned on as it went live, which it turns off as
	 * its stream ends, bringing its audience into the free places: true only with `first`, and false
	 * with no door or the host's own. It changes with the room's state, never with who's here, so a
	 * `crowd` leaves it as the last view said. Missing from a view that doesn't say it, which reads
	 * as no door that closes.
	 */
	readonly closesWithStream?: boolean;
}

/**
 * How long the host's invitation lasts, from its `at`, on the server's clock: a screen stops showing
 * one once it's over (`audienceInviteEndsAt`). Accepting it is still the server's to decide.
 */
export const AUDIENCE_INVITE_MS = 120_000;

/** When the host's invitation stops being shown, on the server's clock in ms. */
export function audienceInviteEndsAt(invite: { readonly at: number }): number {
	return invite.at + AUDIENCE_INVITE_MS;
}

export const raisedHand: Reader<RaisedHand> = object((hand) => ({
	id: hand.required('id', string),
	name: hand.required('name', string),
	avatar: hand.required('avatar', nullable(string)),
}));

const leader: Reader<AudienceLeader> = object((entry) => ({
	id: entry.required('id', string),
	name: entry.required('name', string),
	points: entry.required('points', number),
}));

const vote: Reader<AudienceVote> = object((last) => ({
	game: last.required('game', string),
	key: last.required('key', string),
	counts: last.required('counts', arrayOf(number)),
	value: last.required('value', number),
}));

const invite: Reader<AudienceInvite> = object((made) => ({
	id: made.required('id', string),
	name: made.required('name', string),
	at: made.required('at', number),
}));

export const roomAudience: Reader<RoomAudience> = object((audience) => ({
	top: audience.required('top', arrayOf(leader)),
	last: audience.required('last', nullable(vote)),
	invite: audience.required('invite', nullable(invite)),
	first: audience.required('first', oneOf([true, false])),
	count: audience.required('count', number),
	hands: audience.required('hands', arrayOf(raisedHand)),
	seats: audience.required('seats', number),
	hostPicks: audience.required('hostPicks', oneOf([true, false])),
	...audience.optional('closesWithStream', oneOf([true, false])),
}));
