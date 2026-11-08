// How long the relay's answer to a report says to wait before the next one, from the error
// tracker's rate limits, which it passes on.

/** The wait after a 429 that doesn't say how long, as Sentry's own SDKs wait. */
export const DEFAULT_PAUSE_MS = 60_000;

/** The relay's answer, as far as the pause goes. */
export interface Answer {
	readonly status: number;
	readonly headers: { get(name: string): string | null };
}

/** The seconds in a Retry-After header, a number of seconds or an HTTP date, as ms from `now`. */
function retryAfter(header: string | null, now: number): number {
	if (header === null) return DEFAULT_PAUSE_MS;
	const seconds = Number(header);
	if (header.trim() !== '' && Number.isFinite(seconds)) return Math.max(0, seconds * 1000);
	const date = Date.parse(header);
	return Number.isNaN(date) ? DEFAULT_PAUSE_MS : Math.max(0, date - now);
}

/**
 * The longest of the limits in an X-Sentry-Rate-Limits header that apply to error reports, in ms.
 * Each limit is `seconds:categories:…`, its categories split by `;`, and none means every one.
 */
function sentryLimits(header: string): number {
	let longest = 0;
	for (const limit of header.split(',')) {
		const [seconds = '', categories = ''] = limit.trim().split(':');
		const applies = categories === '' || categories.split(';').includes('error');
		const wait = Number(seconds);
		if (applies && Number.isFinite(wait)) longest = Math.max(longest, wait * 1000);
	}
	return longest;
}

/** How many ms to send nothing after `answer`, received at `now`: none when it sets no limit. */
export function pauseAfter(answer: Answer, now: number): number {
	const limits = answer.headers.get('X-Sentry-Rate-Limits');
	if (limits !== null) return sentryLimits(limits);
	return answer.status === 429 ? retryAfter(answer.headers.get('Retry-After'), now) : 0;
}
