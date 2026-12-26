// What every game builds on: the GameModule contract, the contexts the app gives a game's lobby, the
// game while it runs and a game that plays rounds of the others, the types of its own texts, the
// app's avatar and its way to keep a covered part of the screen out of reach where the browser has
// no inert, and the zoom an element is drawn at, which a game reaches only through here, a language's
// name, and the pieces the production client's games share, in its look,
// so that every game looks, moves and answers to a finger, the keyboard and a gamepad alike: its
// frame, header, timer, panels, buttons, player rows, points, podium and confetti, its shake, its
// tips and questions, its lobby's controls, cards and start, the lobby laid out around them on a
// phone and a computer, the sound effects, the lobby's asks to the room, what they say, and who's
// in the room, and a game's: its asks and what they say,
// the host's end of the game, the game's end, its ranking, who's ready and who's done, the table's
// row of who's at the game, with their points and marks, under the header on a computer, the player's
// choice as the screen shows it, its end-of-round moments, the word categories, what its screen
// reads of the room, the line one who watches reads where its controls would be, a moment on the
// server's clock, the focus that comes back to its place, and a phase's whole height, which a
// computer lays a piece of it out in.
// Its text field too, the way a field stays in sight over a phone's keyboard and Back leaves it,
// the game's own keys on a physical keyboard, its palette, for what a game paints in its colors, and
// the theme's sizes, for what a game computes with them.
// A question's answer tiles, the keys that pick them, the one ring of what's picked among choices,
// and its chips: to pick, and a label. And the room's audience: its vote under a reveal, its top,
// which the game's end shows, what someone in
// it waits for, and their own vote, which the device keeps until its reveal. And the secret card,
// which a game draws in streamer mode, and how much words shrink to fit their room. And a game's
// result as the app shares it, as an image, where it offers that, and the app's family card, which
// the game's end draws. The plaza's stunts a game names for its table. The pieces the
// app's own screens share, as the Daily Trivia's, come from their own paths too, so that a chunk
// takes only those, and so do an action game's stage, its one button and its loop, which only a
// game that plays them carries.
export { localeName } from '@partydita/core';
export type { ActionOutcome, ActOptions, ServerClock, Timers } from '@partydita/core';
export { Avatar, inertWhile, reachWhileScrolling, zoomOf } from '@partydita/ui';
export { default as ActionNote } from './ActionNote.svelte';
export { answerKeys, placeOfKey, type KeyPress } from './answerKeys';
export { default as AnswerTile } from './AnswerTile.svelte';
export { default as AudienceLine } from './AudienceLine.svelte';
export { default as AudienceTop } from './AudienceTop.svelte';
export { audienceVoteIn, type AudienceShare } from './audienceVote';
export { default as AudienceWait } from './AudienceWait.svelte';
export {
	createAsks,
	isLate,
	isStale,
	type AskNote,
	type AskOptions,
	type Asks,
	type AsksState,
} from './asks';
export { default as BigCountdown } from './BigCountdown.svelte';
export { default as Card } from './Card.svelte';
export { CATEGORY_NAMES, categoryIcon, categoryName, type CategoryKey } from './categories';
export { default as Choice } from './Choice.svelte';
export { default as CompactChip } from './CompactChip.svelte';
export { default as Confetti } from './Confetti.svelte';
export type {
	BackClaim,
	GameContext,
	GameCrowd,
	GameSeat,
	GameSnapshot,
	GameStrip,
	Readable,
	StripCues,
	StripMoment,
	StripReaction,
	StripState,
} from './context';
export { minutesAndSeconds, msLeft, secondsLeft } from './countdown';
export { default as CountUp } from './CountUp.svelte';
export { default as Dialog } from './Dialog.svelte';
export { default as DoneRow } from './DoneRow.svelte';
export { default as EndGameButton } from './EndGameButton.svelte';
export { default as EndGameDialog } from './EndGameDialog.svelte';
export { default as Enter } from './Enter.svelte';
export { default as Face } from './Face.svelte';
export type { FamilyCard } from './family';
export { default as FilterChip } from './FilterChip.svelte';
export { fitScale } from './fit';
export { default as Fold } from './Fold.svelte';
export { followKeyboard, type FollowOptions } from './keyboard';
export { lowAndWide } from './place';
export { leaveOnBack } from './leaveOnBack';
export { keptVote, type KeptChoice, type KeptVote, type VoteQuestion } from './keptVote';
export { default as Frame } from './Frame.svelte';
export { default as FootBar } from './FootBar.svelte';
export { default as GameButton } from './GameButton.svelte';
export { default as GameEnd } from './GameEnd.svelte';
export { default as Header } from './Header.svelte';
export { default as Icon } from './Icon.svelte';
export { default as IconButton } from './IconButton.svelte';
export { ICONS, type IconShape, type KitIcon } from './icons';
export type {
	LobbyBots,
	LobbyContext,
	LobbyHeading,
	LobbyMember,
	LobbySelection,
	LobbySnapshot,
	MountedLobby,
} from './lobby';
export { default as LobbyLayout } from './LobbyLayout.svelte';
export { default as LobbyPlayers } from './LobbyPlayers.svelte';
export { default as LocaleChip } from './LocaleChip.svelte';
export { lobbyChips } from './lobbyRow';
export {
	createLobbyRequests,
	refusalOf,
	type LobbyNote,
	type LobbyRefusal,
	type LobbyRequests,
	type LobbyState,
} from './lobbyRequests';
export { FORGETFUL, type GameMemory } from './memory';
export type { GameModule, MountedGame } from './module';
export { followMoments, type Moment, type MomentWords } from './moments';
export { lessMotion, roomToPop } from './motion';
export { matchingPace, paceName, paceSummary, PACES, sameOption, type Pace } from './pace';
export { default as OptionChip } from './OptionChip.svelte';
export { default as OptionChips } from './OptionChips.svelte';
export { default as PaceChip } from './PaceChip.svelte';
export { namesList } from './names';
export type { OtherGames, RoundGame } from './otherGames';
export { PALETTE } from './palette';
export { default as Panel } from './Panel.svelte';
export { placeFocus, type PlaceFocus } from './placeFocus';
export { default as PlayerRow } from './PlayerRow.svelte';
export {
	nameOf,
	namesOf,
	pointsOf,
	sheetOf,
	type Names,
	type PointsFormat,
	type SheetRow,
	type Who,
} from './points';
export { default as Pop } from './Pop.svelte';
export { default as RankedList } from './RankedList.svelte';
export { pageKeys } from './pageKeys';
export { rankedOf, standingsIn, totalsBefore, type PointsView, type Ranking } from './ranking';
export {
	chipTotalOf,
	hostSeated,
	leadSeated,
	orNull,
	privateViewOf,
	screenRoomOf,
	watchingOf,
	type ScreenRoom,
} from './reading';
export { readyOf, type ReadyCount } from './ready';
export { gameRefusalOf, sayGameRefusal, type GameRefusal } from './refusals';
export { default as RequestNote } from './RequestNote.svelte';
export { returnFocus } from './returnFocus.svelte';
export { default as Ring } from './Ring.svelte';
export type { RoundPlayer, RoundsContext, RoundsModule } from './rounds';
export { default as RulesDialog } from './RulesDialog.svelte';
export { default as ScoreChip } from './ScoreChip.svelte';
export { default as ScoreRow } from './ScoreRow.svelte';
export { default as ScoreSheet } from './ScoreSheet.svelte';
export { default as SecretCard } from './SecretCard.svelte';
export { default as Segmented } from './Segmented.svelte';
export { default as Shake } from './Shake.svelte';
export {
	SHARED_PLACES,
	sharedPodium,
	type SharedAward,
	type SharedNight,
	type SharedPerson,
	type SharedPlace,
	type SharedResult,
	type ShareResult,
} from './share';
export { shownChoice, type ChoiceTap } from './shownChoice';
export { SIZES } from './sizes';
export { readAt } from './serverMoment';
export { READ_EVERY_MS, serverNow, type ServerNow } from './serverNow.svelte';
export {
	localSoundsOf,
	SOUND_FILES,
	SOUND_GAINS,
	soundsOf,
	ticker,
	TICK_UNDER_SECONDS,
	type GameSound,
	type SoundEffect,
	type Sounds,
} from './sound';
export { standingsOf, type Standing } from './standings';
export { default as StartBar } from './StartBar.svelte';
export { default as Stepper } from './Stepper.svelte';
export { LAUNCH_SPOTS, STUNTS, type LaunchSpot, type StripStunt, type StuntName } from './stunts';
export { default as Switch } from './Switch.svelte';
export {
	chipOf,
	chipWords,
	tableOf,
	valueWords,
	type MarkWords,
	type Table,
	type TableChip,
	type TableMark,
	type TableValue,
} from './table';
export { default as TableRow } from './TableRow.svelte';
export type {
	GameLocales,
	GameName,
	GameTexts,
	GameTranslate,
	GameTranslation,
	KitKey,
	KitTranslate,
	WheelLine,
} from './texts';
export { default as TextField } from './TextField.svelte';
export { optionFill, TILE_LETTERS, type TileLook } from './tile';
export { default as Theme } from './Theme.svelte';
export { default as Timer } from './Timer.svelte';
export { takeTip } from './tips';
export { default as Tip } from './Tip.svelte';
export { watchingLineOf } from './watching';
export { wholeHeightUnder, type AskWholeHeight } from './wholeHeight';
