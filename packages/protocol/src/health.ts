// Whether the server answers: the one endpoint that does even during maintenance.
import { object, oneOf, parser, string, type Parse } from './parse';
import type { ApiRequest } from './request';

export interface Health {
	readonly ok: true;
	/** The server's version, for information only. */
	readonly version: string;
}

export const parseHealth: Parse<Health> = parser(
	object((health) => ({
		ok: health.required('ok', oneOf([true])),
		version: health.required('version', string),
	})),
);

export function checkHealth(): ApiRequest<Health, never> {
	return { method: 'GET', path: '/api/health', session: 'none', parse: parseHealth, errors: [] };
}
