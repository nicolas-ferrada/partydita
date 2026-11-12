// The site's legal pages, the terms of use and the privacy notice, which the consent links to, and
// the account screen's and the settings' feet.

/** One of the site's legal pages. */
export type LegalPage = 'terms' | 'privacy';

/** Both, in the order the screens' feet list them. */
export const LEGAL_PAGES: readonly LegalPage[] = ['terms', 'privacy'];

/**
 * Where each is, on the page's own origin, the server's, which serves both in either language, and
 * its name's key.
 */
export const LEGAL_PAGE: Readonly<
	Record<LegalPage, { readonly path: string; readonly name: 'legal.terms' | 'legal.privacy' }>
> = {
	terms: { path: '/terms', name: 'legal.terms' },
	privacy: { path: '/privacy', name: 'legal.privacy' },
};
