// The client's build as the checks read it: its page and its plaza, by their keys in Vite's
// manifest.

/** The client's page: the browser loads it, its entry module and that module's imports up front. */
export const PAGE = 'index.html';

/** The plaza's module, as the manifest keys it: from the client's folder, where Vite's root is. */
export const PLAZA = '../../packages/plaza/src/index.ts';

/** The stream page's module, which an OBS link loads in place of the app, as the manifest keys it. */
export const STREAM_PAGE = 'src/stream/streamPage.ts';

/** A game's module, as the manifest keys it, by the game's folder in `games/`. */
export const gameModule = (folder: string): string => `../../games/${folder}/src/index.ts`;
