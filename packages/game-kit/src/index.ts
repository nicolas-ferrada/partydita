// What every game builds on: the GameModule contract, the context the app gives a game while it
// runs, the types of its own texts, the app's own button and avatar, which a game reaches only
// through here, so that every game looks and answers to a finger, the keyboard and a gamepad as the
// app does, and the pieces every game shares, such as the scoreboard and the sound effects.
export type { ActionOutcome, ActOptions, ServerClock, Timers } from '@partydita/core';
export { Avatar, Button } from '@partydita/ui';
export type {
	GameContext,
	GameSeat,
	GameSnapshot,
	GameStrip,
	Readable,
	StripCues,
	StripMoment,
	StripReaction,
	StripState,
} from './context';
export type { GameModule, MountedGame } from './module';
export { default as Scoreboard } from './Scoreboard.svelte';
export {
	SOUND_FILES,
	soundsOf,
	ticker,
	TICK_UNDER_SECONDS,
	type GameSound,
	type SoundEffect,
	type Sounds,
} from './sound';
export { standingsOf, type Standing } from './standings';
export type {
	GameLocales,
	GameTexts,
	GameTranslate,
	GameTranslation,
	KitKey,
	KitTranslate,
} from './texts';
