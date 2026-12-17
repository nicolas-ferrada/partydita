// The test build's demo of the drawing pad, for trying it by hand before a game draws on it: in a
// browser, on a phone and inside Discord, where the edge's swipes and a phone's small screen are the
// risks. The link that opens the app asks for it by its source, which both reach: the address's
// `?from=draw-demo`, and a link to the Activity with `custom_id=draw-demo`. Only a build made to
// allow it listens (`VITE_DRAW_DEMO`), and the page shows the demo alone, rather than the app.

/** The link source that asks for the demo. */
export const DRAW_DEMO_SOURCE = 'draw-demo';

/** Whether the link that opened the app, by its source, asks for the demo. */
export function isDrawDemo(linkSource: string | undefined): boolean {
	return linkSource === DRAW_DEMO_SOURCE;
}
