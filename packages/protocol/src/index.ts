// The server's API as the app consumes it, with no dependencies: each endpoint's call, the
// parsers that check what it answers, and its error codes.
export {
	GENERIC_ERROR_CODES,
	isErrorCode,
	parseErrorBody,
	type ErrorBody,
	type GenericErrorCode,
} from './errors';
export { ProtocolError, type Parse } from './parse';
export { noContent, type ApiRequest, type SessionUse } from './request';
