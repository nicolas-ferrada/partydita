// The server's API as the app consumes it, with no dependencies: each endpoint's call, the
// parsers that check what it answers, and its error codes.
export { readSessionClaims, type SessionClaims } from './claims';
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
	GENERIC_ERROR_CODES,
	isErrorCode,
	parseErrorBody,
	type ErrorBody,
	type GenericErrorCode,
} from './errors';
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
export { ACCOUNT_KINDS, NICKNAME_MAX_LENGTH, type AccountKind, type PublicUser } from './user';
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
