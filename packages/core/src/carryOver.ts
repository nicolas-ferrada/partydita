// What the previous client kept on the device, carried over once into this client's own keys: the
// session's token, the language, the volume, streamer mode and the community's cards it closed. It
// ran on the same origins, so its data is in the same storage, under keys of its own.
import { readSessionClaims } from '@partydita/protocol';
import { clamp } from './clamp';
import { LOCALES, matchLocale } from './i18n/locale';
import { LOCALE_KEY } from './i18n/preference';
import { PREVIOUS_SESSION_KEY, SESSION_KEY, type ErasableStore } from './identity';
import { PREFIX } from './storage';

/**
 * The preferences, kept outside core, that the previous client's volume, streamer mode and closed
 * community cards become.
 */
export interface CarryOverTargets {
	/** The volume's key, and this client's levels by the value saved, each with its gain: 0 is silence. */
	readonly volume: { readonly key: string; readonly levels: Readonly<Record<string, number>> };
	/** Streamer mode's key, and the value saved while it's on. */
	readonly streamerMode: { readonly key: string; readonly on: string };
	/**
	 * The closed community cards' key, and the value saved for those the previous client closed, by
	 * its names for them: none where none of them is this client's.
	 */
	readonly closedCards: {
		readonly key: string;
		readonly value: (closed: readonly string[]) => string | undefined;
	};
}

// Each of its values JSON-encoded, the session's object as a string within that.
const PREVIOUS_LOCALE = 'flutter.party.locale';
const PREVIOUS_VOLUME = 'flutter.party.sound.volume';
// Its older mute, from before its volume went down to silence: true silenced it, whatever the
// volume said.
const PREVIOUS_MUTED = 'flutter.party.sound.muted';
// Kept, with any value, only while it was on.
const PREVIOUS_STREAMER = 'flutter.party.streamer';
// A list of the cards' names.
const PREVIOUS_CLOSED_CARDS = 'flutter.party.community.closed';

// Set once it has run, so that it never runs again: a session forgotten here never comes back.
const MARKER = `${PREFIX}carriedOver`;

// Two distances this close are a tie: decimals aren't exact in binary, so a gain halfway between two
// levels may come out a hair nearer either.
const SAME = 1e-9;

/**
 * Copies what the previous client kept in the store that `open` returns, wherever this client has
 * nothing kept yet, and never removes it. It runs once per device, before anything reads the
 * store. A value it can't read is skipped. A store that throws, or can't be reached, leaves the rest
 * for the next start, and nothing throws. Nothing it reads is ever logged or reported.
 */
export function carryOver(
	open: () => ErasableStore | null | undefined,
	targets: CarryOverTargets,
): void {
	try {
		const store = open();
		if (!store || store.getItem(MARKER) !== null) return;
		const copy = (key: string, value: string | undefined): void => {
			if (value !== undefined && store.getItem(key) === null) store.setItem(key, value);
		};
		copy(SESSION_KEY, token(decoded(decoded(store.getItem(PREVIOUS_SESSION_KEY)))));
		copy(
			PREFIX + targets.streamerMode.key,
			store.getItem(PREVIOUS_STREAMER) === null ? undefined : targets.streamerMode.on,
		);
		const locale = decoded(store.getItem(PREVIOUS_LOCALE));
		// Any locale the app carries: what the build offers is read as the pick is (savedLocale).
		copy(
			PREFIX + LOCALE_KEY,
			typeof locale === 'string' ? matchLocale(locale, LOCALES) : undefined,
		);
		const volume = decoded(store.getItem(PREVIOUS_VOLUME));
		copy(
			PREFIX + targets.volume.key,
			nearestLevel(
				decoded(store.getItem(PREVIOUS_MUTED)) === true
					? 0
					: typeof volume === 'number'
						? clamp(volume, 0, 1)
						: undefined,
				targets.volume.levels,
			),
		);
		const closed = decoded(store.getItem(PREVIOUS_CLOSED_CARDS));
		copy(
			PREFIX + targets.closedCards.key,
			Array.isArray(closed)
				? targets.closedCards.value(
						closed.filter((name: unknown): name is string => typeof name === 'string'),
					)
				: undefined,
		);
		store.setItem(MARKER, '1');
	} catch {
		// Nothing to do: the error may carry what was read, and the start goes on without it.
	}
}

/** The value JSON-encoded in `text`, or undefined where it isn't a text of JSON. */
function decoded(text: unknown): unknown {
	if (typeof text !== 'string') return undefined;
	try {
		return JSON.parse(text);
	} catch {
		return undefined;
	}
}

/** The token of the previous client's session, where it kept one that reads as a session. */
function token(session: unknown): string | undefined {
	const kept = typeof session === 'object' && session !== null && 'token' in session;
	const value = kept ? session.token : undefined;
	return typeof value === 'string' && readSessionClaims(value) ? value : undefined;
}

/**
 * The level nearest `gain`, the quieter of two as near: silence only for silence, so that sound
 * that played still plays.
 */
function nearestLevel(
	gain: number | undefined,
	levels: Readonly<Record<string, number>>,
): string | undefined {
	if (gain === undefined) return undefined;
	let nearest: string | undefined;
	let distance = Infinity;
	for (const [level, value] of Object.entries(levels).sort(([, a], [, b]) => a - b)) {
		if ((value === 0) !== (gain === 0)) continue;
		const off = Math.abs(value - gain);
		if (off < distance - SAME) {
			nearest = level;
			distance = off;
		}
	}
	return nearest;
}
