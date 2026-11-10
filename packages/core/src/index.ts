// The app's logic below the UI, with no DOM: session, a room's connection and a stream screen's
// stay, i18n, the Platform interface, and the version file.
export {
	createApiClient,
	type ApiClient,
	type Fetch,
	type HttpRequest,
	type HttpResponse,
} from './api/client';
export { ApiError, NetworkError } from './api/errors';
export { describeErrorCode, describeFailure, type Failure, type OwnCode } from './api/failure';
export { clamp } from './clamp';
export { UNAVAILABLE, type Capability, type Unavailable } from './capability';
export { browserClipboard, type TextWriter } from './clipboard';
export {
	DEFAULT_LOCALE,
	LOCALES,
	matchLocale,
	pickLocale,
	type Locale,
	type LocaleSources,
} from './i18n/locale';
export type { MessageKey, Messages } from './i18n/messages';
export { saveLocale, savedLocale } from './i18n/preference';
export {
	fillText,
	localeName,
	translator,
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
	type PlatformSignIn,
	type SessionStore,
	type SignInRedirect,
} from './identity';
export type {
	ActivityRoom,
	Clipboard,
	Device,
	ExternalLinks,
	Invite,
	InviteOutcome,
	Lifecycle,
	OnAir,
	Platform,
	PreferenceStorage,
	Relaunch,
	RoomInvite,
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
// Only the stream page starts a stream screen's stay, from its own subpath, so that the entry, which
// imports this barrel, doesn't carry it.
export type { StreamStay, StreamStayOptions, StreamStayState } from './room/streamStay';
export { preferenceStorage, type KeyValueStore } from './storage';
export { runsHot, type Thermal, type ThermalState } from './thermal';
export type { Timers } from './timers';
export { buildIn, isNewer, versionFile, VERSION_FILE } from './version';
