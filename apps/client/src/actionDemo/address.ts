// The test build's demo of an action game's foundations, for checking them by hand and in a headless
// browser before a game plays them: the page's address asks for it, as `?actionDemo=1`, and the page
// shows it alone, in a game's screen, rather than the app. Only a build made to allow it reads the
// address (`VITE_ACTION_DEMO`).

/** The page's query parameter that asks for the demo. */
export const ACTION_DEMO_PARAM = 'actionDemo';

/** Whether a page's query, such as `?actionDemo=1`, asks for the demo. */
export function actionDemoIn(search: string): boolean {
	return new URLSearchParams(search).get(ACTION_DEMO_PARAM) === '1';
}
