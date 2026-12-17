// The link's source in the page's address, taken out once the platform has read it: the address
// reads clean for the whole stay, and one copied from the bar doesn't pass the source on to
// whoever opens it.
import { FROM_PARAM } from '@partydita/protocol';
import type { AddressPage } from './roomAddress';

/**
 * Takes the link's source out of the page's address, keeping the rest of it, in place: the
 * browser's history gets no new entry. An address without one is left alone.
 */
export function dropLinkSourceFromAddress(page: AddressPage): void {
	const { location, history } = page;
	const params = new URLSearchParams(location.search);
	if (!params.has(FROM_PARAM)) return;
	params.delete(FROM_PARAM);
	const query = params.toString();
	try {
		history.replaceState(
			history.state,
			'',
			`${location.pathname}${query === '' ? '' : `?${query}`}${location.hash}`,
		);
	} catch {
		// Nothing to do: a browser may refuse it, as Safari does past a number of calls. The source
		// was already read, and only the address keeps showing it.
	}
}
