// What every game builds on: the GameModule contract, the context the app gives a game while it
// runs, the types of its own texts, and the app's own button and avatar, which a game reaches only
// through here, so that every game looks and answers to a finger, the keyboard and a gamepad as the
// app does.
export type { ActionOutcome, ActOptions, ServerClock, Timers } from '@partydita/core';
export { Avatar, Button } from '@partydita/ui';
export type {
	GameContext,
	GameSeat,
	GameSnapshot,
	GameStrip,
	Readable,
	StripCues,
	StripReaction,
	StripState,
} from './context';
export type { GameModule, MountedGame } from './module';
export type { GameLocales, GameTexts, GameTranslate, GameTranslation } from './texts';
