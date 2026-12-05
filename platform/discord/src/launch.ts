// What Discord launched the Activity for: the custom id that a link which launches it may carry,
// which Discord passes on in the page's query, read as the platform starts and taken out of the
// page's address then.
import type { LaunchIntent } from '@partydita/core';

/**
 * The custom id that the server's daily message for the Daily Trivia, in a server's channel,
 * launches the Activity with: its link, `https://discord.com/activities/<app id>?custom_id=daily`,
 * has Discord open the Activity in that channel with it in the page's query. The two must match.
 */
export const DAILY_CUSTOM_ID = 'daily';

// The query's parameter that Discord passes a launch's custom id in, which its SDK reads as
// `customId`.
const CUSTOM_ID_PARAM = 'custom_id';

/** The part of the page's window whose address carries the launch's custom id. */
export interface LaunchPage {
	readonly location: Pick<Location, 'pathname' | 'search' | 'hash'>;
	readonly history: Pick<History, 'state' | 'replaceState'>;
}

/**
 * What Discord launched the Activity for, as the page's query says: the Daily Trivia for its custom
 * id, and nothing for any other. A launch with none, as from the App Launcher or an invite, carries
 * the word `undefined` there, which says nothing too.
 */
export function launchIntentIn(query: URLSearchParams): LaunchIntent | undefined {
	return query.get(CUSTOM_ID_PARAM) === DAILY_CUSTOM_ID ? 'daily' : undefined;
}

/**
 * Takes the launch's custom id out of the page's address, in place, keeping the rest of it: the
 * browser's history gets no new entry. The SDK, which reads the query as it starts, needs only the
 * rest. An address without it is left alone.
 */
export function dropLaunchFromAddress(page: LaunchPage): void {
	const { location, history } = page;
	const params = new URLSearchParams(location.search);
	if (!params.has(CUSTOM_ID_PARAM)) return;
	params.delete(CUSTOM_ID_PARAM);
	const query = params.toString();
	try {
		history.replaceState(
			history.state,
			'',
			`${location.pathname}${query === '' ? '' : `?${query}`}${location.hash}`,
		);
	} catch {
		// Nothing to do: a browser may refuse it, as Safari does past a number of calls. Only a reload
		// of this page would then be launched for it again.
	}
}
