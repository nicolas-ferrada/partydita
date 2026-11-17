// "Your profile" on its way, from the press that opens it to what it shows: one wait, whose one
// shape stands for its code and the profile alike, so that what comes fades in once, where its
// shape stood.

/**
 * Whether "Your profile" waits: while its code comes, and then, while its frame's shape still
 * stands for what it shows, until it says that what it shows is there (`coming`: the profile, or
 * why it didn't come), which it hasn't yet as it mounts. Once it showed, a wait of its own, as
 * after "Try again", has its own shapes.
 */
export function profileWaits(
	code: boolean,
	covered: boolean,
	coming: boolean | undefined,
): boolean {
	return !code || (covered && coming !== false);
}
