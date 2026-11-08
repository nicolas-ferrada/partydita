// What an avatar draws from its key: the nickname's initial on the player's own color, a preset's
// icon on the preset's color, or the server's photo of the player or their 3D character's portrait
// over their initial.
import {
	avatarPhotoPath,
	readAvatarKey,
	type AvatarPreset,
	type Character,
	type CharacterKey,
} from '@partydita/protocol';

/** The plaza's ink: an initial's letter, and most presets' icons, are drawn in it. */
export const INK = '#1D1440';

/** The colors an initial is drawn on: the plaza's bright ones, light enough under the ink. */
export const INITIAL_COLORS = [
	'#FF5DA2',
	'#FFD166',
	'#06D6A0',
	'#4CC9F0',
	'#FF9F5B',
	'#B388FF',
] as const;

/** A preset's color, and the color its icon is drawn in on it. */
export interface PresetColors {
	readonly color: string;
	readonly ink: string;
}

/** Each preset's colors, from the plaza's palette and the app's purple. */
export const PRESET_COLORS: Readonly<Record<AvatarPreset, PresetColors>> = {
	paw: { color: '#C98042', ink: INK },
	rabbit: { color: '#EADBC8', ink: INK },
	bird: { color: '#4CC9F0', ink: INK },
	bee: { color: '#FFD166', ink: INK },
	pizza: { color: '#FF9F5B', ink: INK },
	icecream: { color: '#FF5DA2', ink: INK },
	rocket: { color: '#5B3CC4', ink: '#FFFFFF' },
	gamepad: { color: '#06D6A0', ink: INK },
	music: { color: '#B388FF', ink: INK },
	bolt: { color: '#FFB27A', ink: INK },
	heart: { color: '#F23A4E', ink: INK },
	masks: { color: '#FC685E', ink: INK },
};

/** What an avatar draws, with its colors. */
export type AvatarLook =
	| { readonly kind: 'initial'; readonly initial: string; readonly color: string }
	| {
			readonly kind: 'preset';
			readonly preset: AvatarPreset;
			readonly color: string;
			readonly ink: string;
	  }
	/** The photo, at its relative address, and the initial to show until it loads or if it fails. */
	| {
			readonly kind: 'photo';
			readonly src: string;
			readonly initial: string;
			readonly color: string;
	  }
	/** The character's portrait, which the app renders, and the initial until it's there or if it fails. */
	| {
			readonly kind: 'portrait';
			readonly key: CharacterKey;
			readonly character: Character;
			readonly initial: string;
			readonly color: string;
	  };

/**
 * What a player's avatar draws, from the key the server sends. A key off the shape, or a preset
 * this app doesn't know, draws the initial.
 */
export function avatarLook(playerId: string, nickname: string, key: string | null): AvatarLook {
	const drawing = readAvatarKey(key);
	if (drawing.kind === 'preset') {
		return { kind: 'preset', preset: drawing.preset, ...PRESET_COLORS[drawing.preset] };
	}
	const initial = initialOf(nickname);
	const color = initialColor(playerId);
	if (drawing.kind === 'photo') {
		return { kind: 'photo', src: avatarPhotoPath(playerId, drawing.version), initial, color };
	}
	if (drawing.kind === 'character') {
		return { kind: 'portrait', key: drawing.key, character: drawing.character, initial, color };
	}
	return { kind: 'initial', initial, color };
}

/**
 * The color a player's initial is drawn on, picked from their id: the same on every screen and
 * every load.
 */
export function initialColor(playerId: string): string {
	// FNV-1a, 32 bits, over the id's UTF-16 code units: a few lines that spread UUIDs evenly. Changing
	// it would change every player's color.
	let hash = 0x811c9dc5;
	for (let i = 0; i < playerId.length; i++) {
		hash = Math.imul(hash ^ playerId.charCodeAt(i), 0x01000193);
	}
	return INITIAL_COLORS[(hash >>> 0) % INITIAL_COLORS.length] ?? INITIAL_COLORS[0];
}

/**
 * A nickname's initial, in capitals: its first character as a reader sees it, so an accented letter
 * or an emoji stays whole. Where the browser can't split text that way, its first code point,
 * composed first so that an accented letter still stays whole.
 */
export function initialOf(nickname: string): string {
	return firstCharacter(nickname.trim().normalize()).toUpperCase();
}

function firstCharacter(text: string): string {
	if (typeof Intl.Segmenter !== 'function') return Array.from(text)[0] ?? '';
	for (const { segment } of new Intl.Segmenter().segment(text)) return segment;
	return '';
}
