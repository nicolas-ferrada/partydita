// The server's API as the app consumes it, with no dependencies: each endpoint's call, the
// parsers that check what it answers, and its error codes; and the room socket's messages both
// ways, with its actions and its codes.
export {
	changeProfile,
	deleteAccount,
	getMe,
	logOutEverywhere,
	LOGOUT_EVERYWHERE_ERROR_CODES,
	ME_ERROR_CODES,
	parseMe,
	PROFILE_ERROR_CODES,
	unlinkAccount,
	UNLINK_ERROR_CODES,
	type AvatarPhoto,
	type LinkedAccount,
	type LogoutEverywhereErrorCode,
	type Me,
	type MeErrorCode,
	type ProfileChange,
	type ProfileErrorCode,
	type Unlink,
	type UnlinkErrorCode,
} from './account';
export {
	AVATAR_KEY,
	AVATAR_PHOTO_ERROR_CODES,
	AVATAR_PRESETS,
	avatarPhotoPath,
	readAvatarKey,
	type AvatarChoice,
	type AvatarDrawing,
	type AvatarPhotoErrorCode,
	type AvatarPreset,
} from './avatars';
export { readSessionClaims, type SessionClaims } from './claims';
export {
	actMessage,
	writeClientMessage,
	type ActMessage,
	type ClientMessage,
} from './clientMessages';
export {
	acceptConsent,
	acceptPendingSignIn,
	cancelPendingSignIn,
	CONSENT_ERROR_CODES,
	CONSENT_VERSION,
	hasConsent,
	PENDING_ERROR_CODES,
	type ConsentAccept,
	type ConsentErrorCode,
	type PendingAccept,
	type PendingErrorCode,
} from './consent';
export {
	ERROR_REPORT_ERROR_CODES,
	errorReportAuth,
	errorReportEnvelope,
	errorReportUrl,
	type ErrorReportErrorCode,
	type ErrorReportEvent,
	type ErrorReportException,
	type ErrorReportFrame,
} from './errorReports';
export {
	GENERIC_ERROR_CODES,
	isErrorCode,
	parseErrorBody,
	type ErrorBody,
	type GenericErrorCode,
} from './errors';
export { checkHealth, parseHealth, type Health } from './health';
export { CONTENT_LOCALES, type ContentLocale } from './locales';
export {
	LOGIN_ERROR_CODES,
	LOGIN_RETURN_PARAMS,
	readLoginReturn,
	type LoginErrorCode,
	type LoginOutcome,
	type LoginReturn,
} from './loginReturn';
export { ProtocolError, type Parse } from './parse';
export {
	PROVIDERS,
	WEB_SIGN_IN_PROVIDERS,
	type Provider,
	type WebSignInProvider,
} from './providers';
export { noContent, type ApiRequest, type SessionUse } from './request';
export { ROOM_PARAM, roomLink } from './roomLink';
export {
	ACTION_ERROR_CODES,
	ACTION_ID_MIN_LENGTH,
	ADVANCE_ERROR_CODES,
	advanceRoom,
	blockPlayer,
	leaveRoom,
	REMOVE_PLAYER_ERROR_CODES,
	removePlayer,
	RENAME_ERROR_CODES,
	renameInRoom,
	REPORT_ERROR_CODES,
	REPORT_REASONS,
	reportPlayer,
	ROOM_AVATAR_ERROR_CODES,
	setRoomAvatar,
	TRANSFER_HOST_ERROR_CODES,
	transferHost,
	type Action,
	type ActionErrorCode,
	type AdvanceErrorCode,
	type RemovePlayerErrorCode,
	type RenameErrorCode,
	type ReportErrorCode,
	type ReportReason,
	type RoomAvatarErrorCode,
	type TransferHostErrorCode,
} from './roomActions';
export {
	GAME_END_REASONS,
	LEAVE_REASONS,
	readRoomEvent,
	type GameEndReason,
	type KnownRoomEvent,
	type LeaveReason,
	type RoomEvent,
	type RoomEventData,
	type RoomEventType,
} from './roomEvents';
export { ROOM_PLATFORMS, roomSocketPath, type RoomPlatform } from './roomSocket';
export {
	ACTION_TIMEOUT_MS,
	HEARTBEAT_ANSWER_MS,
	HEARTBEAT_INTERVAL_MS,
	OPENING_STEP_MS,
	OVERDUE_NUDGE,
	RECONNECT_BACKOFF,
} from './roomTiming';
export {
	PLAYER_ROLES,
	type GameState,
	type LastResult,
	type PlayerRole,
	type RoomAudience,
	type RoomBots,
	type RoomPlayer,
	type RoomView,
	type SelectedGame,
} from './roomView';
export {
	ACTIVITY_ROOM_ERROR_CODES,
	CREATE_ROOM_ERROR_CODES,
	createRoom,
	findRoomByCode,
	getActivityRoom,
	getRoomTicket,
	parseRoomRef,
	parseRoomTicket,
	ROOM_BY_CODE_ERROR_CODES,
	ROOM_CODE_LENGTH,
	ROOM_TICKET_ERROR_CODES,
	roomCode,
	type ActivityInstance,
	type ActivityRoomErrorCode,
	type CreateRoomErrorCode,
	type NewRoom,
	type RoomByCodeErrorCode,
	type RoomRef,
	type RoomTicket,
	type RoomTicketErrorCode,
} from './rooms';
export {
	readServerMessage,
	type AckMessage,
	type AudienceMeMessage,
	type CrowdMessage,
	type ErrMessage,
	type FxMessage,
	type HeartbeatAck,
	type LiveMessage,
	type PongMessage,
	type PresenceMessage,
	type PrivateMessage,
	type ProgressMessage,
	type ServerMessage,
	type StateMessage,
	type ViewMessage,
	type WalkMessage,
	type Welcome,
} from './serverMessages';
export {
	parseAuthResult,
	REFRESH_ERROR_CODES,
	refreshSession,
	TICKET_RENEWAL_MARGIN_MS,
	type AuthResult,
	type RefreshErrorCode,
} from './session';
export {
	DISCORD_ACTIVITY_ERROR_CODES,
	DISCORD_NATIVE_ERROR_CODES,
	GOOGLE_NATIVE_ERROR_CODES,
	GUEST_ERROR_CODES,
	parseDiscordActivityLogin,
	signInAsGuest,
	signInWithDiscordActivity,
	signInWithDiscordNative,
	signInWithGoogleNative,
	type DiscordActivityCode,
	type DiscordActivityErrorCode,
	type DiscordActivityLogin,
	type DiscordNativeErrorCode,
	type DiscordNativeLogin,
	type GoogleNativeErrorCode,
	type GoogleNativeLogin,
	type GuestErrorCode,
	type GuestRequest,
} from './signIn';
export {
	CLOSE_CODES,
	reconnectsAfterClose,
	reconnectsAfterError,
	SOCKET_ERROR_CODES,
	type CloseCode,
	type CodeOutcome,
	type SocketErrorCode,
} from './socketCodes';
export { ACCOUNT_KINDS, NICKNAME_MAX_LENGTH, type AccountKind, type PublicUser } from './user';
export {
	buildWalk,
	STEERED_WALK_INTERVAL_MS,
	WALK_INTERVAL_MS,
	type Place,
	type TableSeat,
	type TimedWalk,
	type Walk,
} from './walk';
export {
	HANDOFF_ERROR_CODES,
	parseOAuthRedirect,
	pickUpWebSignIn,
	startWebSignIn,
	WEB_SIGN_IN_START_ERROR_CODES,
	type HandoffErrorCode,
	type OAuthRedirect,
	type OAuthStart,
	type WebSignInStartErrorCode,
} from './webSignIn';
