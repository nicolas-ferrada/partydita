// The app's logic below the UI, with no DOM: session, connection, i18n, the Platform interface,
// the version file and the chunks a newer build took away, how a wait shows, and the previous
// client's data carried over.
export {
	createApiClient,
	type ApiClient,
	type Fetch,
	type HttpRequest,
	type HttpResponse,
} from './api/client';
export { ApiError, NetworkError } from './api/errors';
export {
	describeErrorCode,
	describeFailure,
	suspensionOf,
	type Failure,
	type OwnCode,
} from './api/failure';
export { carryOver, type CarryOverTargets } from './carryOver';
export { fetchChunk, type ChunkFailure, type FetchedChunk, type VersionCheck } from './chunk';
export { clamp } from './clamp';
export { UNAVAILABLE, type Capability, type Unavailable } from './capability';
export {
	DEFAULT_LOCALE,
	LOCALES,
	localeTag,
	matchLocale,
	offeredLocales,
	pickLocale,
	type Locale,
	type LocaleSources,
} from './i18n/locale';
export { translator } from './i18n/dictionaries';
export { loadLaterMessages, loadMessages, reloadIn } from './i18n/load';
export type { FirstMessages, LaterMessages, MessageKey, Messages } from './i18n/messages';
export { localeGoTo, localeName, localeShortName } from './i18n/names/names';
export { saveLocale, savedLocale } from './i18n/preference';
export { languageCame, languageFailed, pickLanguage, type LocaleState } from './i18n/switch';
export {
	fillText,
	translatorOf,
	type TextArgs,
	type TextParams,
	type Translate,
	type TranslateArgs,
} from './i18n/translate';
export {
	identityStorage,
	type Authorization,
	type ErasableStore,
	type Identity,
	type PlatformAccount,
	type PlatformSignIn,
	type SessionStore,
	type SignInRedirect,
} from './identity';
export type {
	ActivityPeople,
	ActivityRoom,
	AppClose,
	Device,
	ExternalLinks,
	ImageShare,
	ImageShareOutcome,
	ImageToShare,
	Invite,
	InviteOutcome,
	Lifecycle,
	LifecycleFailure,
	Platform,
	PreferenceStorage,
	Relaunch,
	RoomInvite,
	TextClipboard,
	TextShare,
	TextShareOutcome,
} from './platform';
export {
	createSession,
	type Session,
	type SessionOptions,
	type SessionState,
} from './session/session';
export type { SignedIn } from './session/signedIn';
export type { ActionOutcome, ActOptions } from './room/actions';
export { reconnectDelay } from './room/backoff';
export type { ServerClock } from './room/clock';
export {
	createRoomConnection,
	type RoomConnection,
	type RoomConnectionOptions,
} from './room/connection';
export type { RoomSession } from './room/opening';
export type { RoomSnapshot } from './room/snapshot';
export type { OpenSocket, RoomSocket, SocketEvents } from './room/socket';
export type { RoomConnectionState, RoomExit } from './room/state';
export { releaseOf } from './release';
export { preferenceStorage, type KeyValueStore } from './storage';
export { runsHot, type Thermal, type ThermalState } from './thermal';
export type { Timers } from './timers';
export { buildIn, isNewer, versionFile, VERSION_FILE } from './version';
export { createWait, type Wait, type WaitLook, type WaitOptions } from './wait';
