// The readers every parser is built from: each checks one value and says where it went wrong.

/**
 * A value from the server that isn't the shape the API promises. Its message says where and what
 * was expected, never the value itself, which can hold a player's data or a token.
 */
export class ProtocolError extends Error {
	override readonly name = 'ProtocolError';
	/** Where in the value it failed, such as `body.user.kind`. */
	readonly at: string;

	constructor(at: string, expected: string) {
		super(`${at}: expected ${expected}`);
		this.at = at;
	}
}

/** Checks one value, found at `at`, and returns it typed, or throws a ProtocolError. */
export type Reader<T> = (value: unknown, at: string) => T;

/** Checks a whole value, such as a response's body, and throws a ProtocolError when it's off-shape. */
export type Parse<T> = (value: unknown) => T;

export const string: Reader<string> = (value, at) => {
	if (typeof value !== 'string') throw new ProtocolError(at, 'a string');
	return value;
};

/**
 * A URL the app sends the player to, as a provider's authorization, so nothing but https gets
 * through, such as a javascript: URL.
 */
export const httpsUrl: Reader<string> = (value, at) => {
	const url = string(value, at);
	if (!url.startsWith('https://')) throw new ProtocolError(at, 'an https URL');
	return url;
};

export const number: Reader<number> = (value, at) => {
	if (typeof value !== 'number' || !Number.isFinite(value)) throw new ProtocolError(at, 'a number');
	return value;
};

/** One of a fixed set of strings or booleans, as the API's unions. */
export function oneOf<const T extends string | boolean>(options: readonly T[]): Reader<T> {
	return (value, at) => {
		if (!(options as readonly unknown[]).includes(value)) {
			throw new ProtocolError(at, `one of ${options.join(', ')}`);
		}
		return value as T;
	};
}

/** Whether a value is one of `values`: the check behind an option that takes a fixed set. */
export const among =
	(values: readonly unknown[]) =>
	(value: unknown): boolean =>
		values.includes(value);

/** A part the phase always has: null there is off-shape. */
export function filled<T>(value: T | null, at: string, expected: string): T {
	if (value === null) throw new ProtocolError(at, expected);
	return value;
}

/** A field that is always present and may be null: `T | null` in the API. */
export function nullable<T>(read: Reader<T>): Reader<T | null> {
	return (value, at) => (value === null ? null : read(value, at));
}

export function arrayOf<T>(read: Reader<T>): Reader<readonly T[]> {
	return (value, at) => {
		if (!Array.isArray(value)) throw new ProtocolError(at, 'an array');
		return value.map((item: unknown, index) => read(item, `${at}[${index}]`));
	};
}

/**
 * Any value that is there, null included: a part the app keeps as the server sent it without
 * reading it, such as a game's own view. Only a missing one is refused.
 */
export const present: Reader<unknown> = (value, at) => {
	if (value === undefined) throw new ProtocolError(at, 'a value');
	return value;
};

/**
 * An object used as a map, such as points by player id. A failure names the map, never the key,
 * which can be a player's id.
 */
export function recordOf<T>(read: Reader<T>): Reader<Readonly<Record<string, T>>> {
	return (value, at) => {
		if (typeof value !== 'object' || value === null || Array.isArray(value)) {
			throw new ProtocolError(at, 'an object');
		}
		// fromEntries makes each key the result's own, so a `__proto__` key can't set its prototype.
		return Object.fromEntries(
			Object.entries(value).map(([key, item]) => [key, read(item, `${at}.*`)]),
		);
	};
}

/** An object's fields, read by name. */
export interface Fields {
	/** A field that must be present. */
	required<T>(key: string, read: Reader<T>): T;
	/**
	 * A field that may be missing (`key?:` in the API), to spread into the result: missing, it
	 * stays missing rather than becoming `undefined`.
	 */
	optional<K extends string, T>(key: K, read: Reader<T>): { readonly [P in K]?: T };
}

/**
 * An object, built from the fields `build` reads. Fields it doesn't read are left out of the
 * result, never refused: the server may add fields at any time.
 */
export function object<T>(build: (fields: Fields) => T): Reader<T> {
	return (value, at) => {
		if (typeof value !== 'object' || value === null || Array.isArray(value)) {
			throw new ProtocolError(at, 'an object');
		}
		const field = (key: string): unknown =>
			// Only its own fields: a missing `constructor` mustn't read Object's.
			Object.prototype.hasOwnProperty.call(value, key)
				? (value as Record<string, unknown>)[key]
				: undefined;
		return build({
			required: (key, read) => read(field(key), `${at}.${key}`),
			optional: <K extends string, T>(key: K, read: Reader<T>) => {
				const found = field(key);
				if (found === undefined) return {};
				return { [key]: read(found, `${at}.${key}`) } as { readonly [P in K]?: T };
			},
		});
	};
}

/** A response body's parser, from its reader. */
export function parser<T>(read: Reader<T>): Parse<T> {
	return (value) => read(value, 'body');
}
