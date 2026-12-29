// An event: a quiz with its own questions for a crowd, where every guest answers on their phone and a
// big screen shows the question and the best ones. It isn't a room: a guest is only a name there, with
// no session, and it has a socket of its own. What the server's API says of it, checked: its calls,
// the socket's messages both ways, the view everyone sees and a guest's own.
import { CONSENT_VERSION } from './consent';
import {
	arrayOf,
	nullable,
	number,
	object,
	oneOf,
	parser,
	ProtocolError,
	string,
	type Reader,
} from './parse';
import type { ApiRequest } from './request';

/** An event's code, five letters: `I` and `O` read as digits, so none has them. */
const EVENT_CODE = /^[A-HJ-NP-Z]{5}$/;

/** The code in an event's address, `/e/ABCDE`, in either case, or null. */
export function eventCodeIn(pathname: string): string | null {
	const code = /^\/e\/([^/]+)\/?$/.exec(pathname)?.[1]?.toUpperCase();
	return code !== undefined && EVENT_CODE.test(code) ? code : null;
}

/** Where an event's page is, from its origin. */
export const eventPath = (code: string): string => `/e/${code}`;

/** What an event says before anyone comes in. */
export interface EventInfo {
	readonly title: string;
	/** The language of its questions, which its page takes too. */
	readonly locale: string;
}

const NOT_FOUND = 'event_not_found';

/** `event_not_found`: no event has this code, or it's over and gone. */
export function eventInfo(code: string): ApiRequest<EventInfo, typeof NOT_FOUND> {
	return {
		method: 'GET',
		path: `/api/events/${code}`,
		session: 'none',
		parse: parser(
			object((info) => ({
				title: info.required('title', string),
				locale: info.required('locale', string),
			})),
		),
		errors: [NOT_FOUND],
	};
}

/**
 * - `bad_nickname`: no name in it. `blocked_word`: the name isn't allowed.
 * - `consent_required`: the terms weren't accepted, or not the ones the server asks for now.
 */
export const EVENT_JOIN_ERROR_CODES = [
	NOT_FOUND,
	'bad_nickname',
	'blocked_word',
	'consent_required',
] as const;

export type EventJoinErrorCode = (typeof EVENT_JOIN_ERROR_CODES)[number];

/** A guest's way in: the token to keep, for this phone to come back as them, and a ticket. */
export interface EventEntry {
	readonly token: string;
	readonly ticket: string;
}

const ticket = parser(object((body) => ({ ticket: body.required('ticket', string) })));
const ticketPath = (code: string): string => `/api/events/${code}/ticket`;

/** Comes in as a new guest, accepting the terms: only once the guest did. */
export function joinEvent(code: string, name: string): ApiRequest<EventEntry, EventJoinErrorCode> {
	return {
		method: 'POST',
		path: ticketPath(code),
		session: 'none',
		body: { name, consent: CONSENT_VERSION },
		parse: parser(
			object((body) => ({
				token: body.required('token', string),
				ticket: body.required('ticket', string),
			})),
		),
		errors: EVENT_JOIN_ERROR_CODES,
	};
}

/**
 * A new ticket for a guest who came in before, sent with their token as the session. `unauthorized`:
 * the token ran out, so ask for the name again.
 */
export function returnToEvent(
	code: string,
): ApiRequest<{ readonly ticket: string }, 'unauthorized' | typeof NOT_FOUND> {
	return {
		method: 'POST',
		path: ticketPath(code),
		session: 'required',
		body: {},
		parse: ticket,
		errors: ['unauthorized', NOT_FOUND],
	};
}

/** A ticket for the host, with the key of their link. `bad_key`: it isn't this event's. */
export function hostEvent(
	code: string,
	key: string,
): ApiRequest<{ readonly ticket: string }, 'bad_key' | typeof NOT_FOUND> {
	return {
		method: 'POST',
		path: ticketPath(code),
		session: 'none',
		body: { key },
		parse: ticket,
		errors: ['bad_key', NOT_FOUND],
	};
}

/** The path of an event's socket, on the page's origin, with a ticket good for one opening. */
export const eventSocketPath = (code: string, ticket: string): string =>
	`/api/events/${code}/ws?ticket=${encodeURIComponent(ticket)}`;

/** An event's phases: waiting for the host, a question, its answer, and the end. */
export const EVENT_PHASES = ['lobby', 'question', 'reveal', 'over'] as const;

export type EventPhase = (typeof EVENT_PHASES)[number];

/** One of the best guests, with their place, which ties share. */
export interface EventRanked {
	readonly id: string;
	readonly name: string;
	readonly points: number;
	readonly place: number;
}

export interface EventQuestion {
	readonly text: string;
	/** Every index refers to this order. They show once answering opens. */
	readonly options: readonly string[];
	/** It counts double, as the last one does. */
	readonly double: boolean;
}

/** What everyone at the event sees. Its times are the server's, in ms. */
export interface EventView {
	readonly code: string;
	readonly title: string;
	readonly locale: string;
	readonly phase: EventPhase;
	/** The question it's at, from 0. */
	readonly index: number;
	readonly total: number;
	readonly question: EventQuestion | null;
	/** When the options show and answering opens: the question is read alone until then. */
	readonly opensAt: number | null;
	readonly closesAt: number | null;
	/** When the phase moves on by itself, or null where the host does it. */
	readonly deadline: number | null;
	/** Each answer stays until the host goes on. */
	readonly hold: boolean;
	/** The right option, one of the question's, and how many chose each. */
	readonly reveal: { readonly correct: number; readonly counts: readonly number[] } | null;
	/** The best ten. */
	readonly top: readonly EventRanked[];
	/** How many have a place. */
	readonly players: number;
}

/** What a guest alone sees of themselves. */
export interface EventMe {
	readonly id: string;
	/** As the event shows it: a second guest by a name gets a number after it. */
	readonly name: string;
	readonly points: number;
	readonly right: number;
	/** The option they chose for this question. */
	readonly choice: number | null;
	/** What this question gave them, from its answer on. */
	readonly gained: number | null;
	readonly place: number | null;
}

/** A guest who is there, as the host's screens list them. */
export interface EventPerson {
	readonly id: string;
	readonly name: string;
}

/** What the server says on the socket. */
export type EventServerMessage =
	| {
			readonly t: 'welcome' | 'state';
			readonly serverTime: number;
			readonly view: EventView;
			/** A guest's own part: none for the host. */
			readonly me?: EventMe;
	  }
	| { readonly t: 'people'; readonly people: readonly EventPerson[] }
	/** How many answered the question `index`, to the host. */
	| { readonly t: 'answered'; readonly index: number; readonly count: number }
	| { readonly t: 'ack'; readonly cid: string }
	| { readonly t: 'err'; readonly cid: string; readonly code: string }
	| { readonly t: 'hb_ack' };

const flag = oneOf([true, false]);
const texts = arrayOf(string);

const question: Reader<EventQuestion> = object((fields) => ({
	text: fields.required('text', string),
	options: fields.required('options', texts),
	double: fields.required('double', flag),
}));

const ranked: Reader<EventRanked> = object((fields) => ({
	id: fields.required('id', string),
	name: fields.required('name', string),
	points: fields.required('points', number),
	place: fields.required('place', number),
}));

const fields: Reader<EventView> = object((view) => ({
	code: view.required('code', string),
	title: view.required('title', string),
	locale: view.required('locale', string),
	phase: view.required('phase', oneOf(EVENT_PHASES)),
	index: view.required('index', number),
	total: view.required('total', number),
	question: view.required('question', nullable(question)),
	opensAt: view.required('opensAt', nullable(number)),
	closesAt: view.required('closesAt', nullable(number)),
	deadline: view.required('deadline', nullable(number)),
	hold: view.required('hold', flag),
	reveal: view.required(
		'reveal',
		nullable(
			object((reveal) => ({
				correct: reveal.required('correct', number),
				counts: reveal.required('counts', arrayOf(number)),
			})),
		),
	),
	top: view.required('top', arrayOf(ranked)),
	players: view.required('players', number),
}));

const view: Reader<EventView> = (value, at) => {
	const read = fields(value, at);
	const asks = read.phase === 'question' || read.phase === 'reveal';
	if (asks && read.question === null) throw new ProtocolError(`${at}.question`, 'the question');
	if (read.phase === 'reveal') {
		const options = read.question?.options ?? [];
		if (read.reveal === null || options[read.reveal.correct] === undefined) {
			throw new ProtocolError(`${at}.reveal`, 'one of the question’s options');
		}
	}
	return read;
};

const me: Reader<EventMe> = object((own) => ({
	id: own.required('id', string),
	name: own.required('name', string),
	points: own.required('points', number),
	right: own.required('right', number),
	choice: own.required('choice', nullable(number)),
	gained: own.required('gained', nullable(number)),
	place: own.required('place', nullable(number)),
}));

const person: Reader<EventPerson> = object((one) => ({
	id: one.required('id', string),
	name: one.required('name', string),
}));

const kind = object((message) => message.required('t', string));

/**
 * Reads one message of an event's socket. Null for a kind this app doesn't know, as a newer server's;
 * throws a ProtocolError on one it knows that's off-shape.
 */
export function readEventMessage(text: string): EventServerMessage | null {
	let value: unknown;
	try {
		value = JSON.parse(text);
	} catch {
		throw new ProtocolError('message', 'JSON');
	}
	const at = 'message';
	const t = kind(value, at);
	switch (t) {
		case 'welcome':
		case 'state':
			return object((message) => ({
				t: t as 'welcome' | 'state',
				serverTime: message.required('serverTime', number),
				view: message.required('view', view),
				...message.optional('me', me),
			}))(value, at);
		case 'people':
			return object((message) => ({
				t: 'people' as const,
				people: message.required('people', arrayOf(person)),
			}))(value, at);
		case 'answered':
			return object((message) => ({
				t: 'answered' as const,
				index: message.required('index', number),
				count: message.required('count', number),
			}))(value, at);
		case 'ack':
			return object((message) => ({ t: 'ack' as const, cid: message.required('cid', string) }))(
				value,
				at,
			);
		case 'err':
			return object((message) => ({
				t: 'err' as const,
				cid: message.required('cid', string),
				code: message.required('code', string),
			}))(value, at);
		case 'hb_ack':
			return { t: 'hb_ack' };
		default:
			return null;
	}
}

/** What a guest or the host asks the event for. */
export interface EventAction {
	readonly type: string;
	readonly payload: object;
}

/** A guest's answer, once for each question. */
export const answerEvent = (index: number, choice: number): EventAction => ({
	type: 'answer',
	payload: { index, choice },
});

/**
 * The host goes on from what they see: starts, closes the question, or leaves its answer. Where the
 * event already went on, it's refused as `stale` rather than skipping what came.
 */
export const nextInEvent = ({ phase, index }: Pick<EventView, 'phase' | 'index'>): EventAction => ({
	type: 'next',
	payload: { phase, index },
});

/** The host keeps each answer on screen until they go on, or lets it go on by itself. */
export const holdEvent = (on: boolean): EventAction => ({ type: 'hold', payload: { on } });

/** The host takes a guest out: that phone doesn't come back. */
export const removeFromEvent = (id: string): EventAction => ({ type: 'remove', payload: { id } });

/** The host plays it again once it's over, from the start and with no points. */
export const playEventAgain = (): EventAction => ({ type: 'again', payload: {} });

/** An action as the socket takes it, with an id of its own that its `ack` or `err` answers. */
export const eventAct = (cid: string, { type, payload }: EventAction): string =>
	JSON.stringify({ t: 'act', cid, type, payload });

/** Why the server closed an event's socket for good: there's no coming back by itself. */
export type EventExit =
	/** Every place is taken: the only one worth trying again. */
	| 'full'
	/** The host took the guest out. */
	| 'removed'
	/** The event is over and gone. */
	| 'gone'
	/** The guest opened it on another tab or phone, which took over. */
	| 'replaced';

/** What a close of an event's socket means, or null for one to open again after. */
export function eventExitOf(code: number, reason: string): EventExit | null {
	if (code === 4009) return 'replaced';
	if (code === 4010) return 'removed';
	if (code !== 4003) return null;
	if (reason === 'event_full') return 'full';
	return reason === 'removed' ? 'removed' : 'gone';
}
