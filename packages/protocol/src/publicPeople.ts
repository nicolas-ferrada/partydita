// How many people play in public rooms now, in each language the server offers them in, as a public
// room's panel offers a room in each.
import { CONTENT_LOCALES, type ContentLocale } from './locales';
import { object, parser, ProtocolError, type Parse, type Reader } from './parse';
import type { ApiRequest } from './request';

/**
 * How many persons are connected to public rooms in each language now, bots and anyone in a room's
 * audience not counted. A language is there only where the server offers it, as Portuguese only
 * where it's turned on: one left out isn't offered, which is never the same as nobody playing.
 */
export interface PublicPeople {
	readonly people: Readonly<Partial<Record<ContentLocale, number>>>;
}

/** How many of something, which is never fractional nor below zero. */
const count: Reader<number> = (value, at) => {
	if (typeof value !== 'number' || !Number.isInteger(value) || value < 0) {
		throw new ProtocolError(at, 'a count');
	}
	return value;
};

export const parsePublicPeople: Parse<PublicPeople> = parser(
	object((answer) => ({
		people: answer.required(
			'people',
			object((people): PublicPeople['people'] =>
				Object.assign({}, ...CONTENT_LOCALES.map((locale) => people.optional(locale, count))),
			),
		),
	})),
);

/** How many play in public rooms now, in each language the server offers them in. */
export function getPublicPeople(): ApiRequest<PublicPeople, never> {
	return {
		method: 'GET',
		path: '/api/public-rooms',
		session: 'required',
		parse: parsePublicPeople,
		errors: [],
	};
}
