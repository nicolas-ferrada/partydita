// What every game builds on: the GameModule contract, the context the app gives a game while it
// runs, and the types of its own texts.
export type { ActionOutcome, ActOptions, ServerClock } from '@partydita/core';
export type {
	GameContext,
	GameSeat,
	GameSnapshot,
	GameStrip,
	Readable,
	StripState,
} from './context';
export type { GameModule, MountedGame } from './module';
export type { GameLocales, GameTexts, GameTranslate, GameTranslation } from './texts';
