// The release a build's error reports name, `<app>@<commit>`, which the deploys upload the build's
// source maps for: one name for both, so that a report finds its maps. It imports nothing, so that
// Node runs it in a deploy as it's written.

/** The app's name in each release. */
const APP = 'partydita';

/** The release of a build made from `commit`. */
export const releaseOf = (commit: string): string => `${APP}@${commit}`;
