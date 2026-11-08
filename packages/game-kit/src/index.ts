// What every game builds on: the GameModule contract, the contexts the app gives a game's lobby and
// the game while it runs, the types of its own texts, the app's own button and avatar, which a game
// reaches only through here, so that every game looks and answers to a finger, the keyboard and a
// gamepad as the app does, a language's name, and the pieces every game shares, such as the
// scoreboard, the sound effects and the lobby's: its rows of choices, its asks to the room, what
// they say, and who's in the room.
export { localeName } from '@partydita/core';
export type { ActionOutcome, ActOptions, ServerClock, Timers } from '@partydita/core';
export { Avatar, Button } from '@partydita/ui';
export { default as ChoiceGroup } from './ChoiceGroup.svelte';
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
export type {
	LobbyBots,
	LobbyContext,
	LobbyMember,
	LobbySelection,
	LobbySnapshot,
	MountedLobby,
} from './lobby';
export { default as LobbyPlayers } from './LobbyPlayers.svelte';
export {
	createLobbyRequests,
	refusalOf,
	type LobbyNote,
	type LobbyRefusal,
	type LobbyRequests,
	type LobbyState,
} from './lobbyRequests';
export type { GameModule, MountedGame } from './module';
export { default as RequestNote } from './RequestNote.svelte';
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
	GameName,
	GameTexts,
	GameTranslate,
	GameTranslation,
	KitKey,
	KitTranslate,
} from './texts';
