// The client's build as the checks read it: its page and its plaza, by their keys in Vite's
// manifest.

/** The client's page: the browser loads it, its entry module and that module's imports up front. */
export const PAGE = 'index.html';

/** The plaza's module, as the manifest keys it: from the client's folder, where Vite's root is. */
export const PLAZA = '../../packages/plaza/src/index.ts';
