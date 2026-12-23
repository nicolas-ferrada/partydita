// Whether the link that opened the app was an ad's or a social profile's (its bio's), by the
// source it says (`?from=`, as the contract lists them: `ad-ig`, `bio-tiktok`…). Whoever comes
// that way arrives cold, often inside the social app's own browser, where a provider's sign-in
// doesn't work: the entry asks them for "Play" alone.

/** Whether the link's source, as the platform read it, is an ad's or a social profile's. */
export function fromSocialLink(linkSource: string | undefined): boolean {
	return /^(ad|bio)-/.test(linkSource ?? '');
}
