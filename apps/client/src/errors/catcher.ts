// Catches the page's uncaught errors and unhandled rejections, and keeps the first few until the
// reporter takes over, which then gets each one as it's caught. It's in the entry, so it only
// holds on to what each event gives.

/**
 * The most reports a page sends: past them, an error that repeats, as one thrown on every frame,
 * would only send more of the same.
 */
export const REPORTS_PER_PAGE = 10;

/** An error as it was caught, before anything is made of it. */
export type Caught =
	| {
			/** Thrown and uncaught. */
			readonly kind: 'error';
			/** What was thrown, which a browser may not give. */
			readonly error: unknown;
			/** The browser's message about it. */
			readonly message: string;
			/** Where it was thrown, as the browser tells it. */
			readonly file: string;
			readonly line: number;
			readonly column: number;
	  }
	| {
			/** A rejected promise that nothing handled. */
			readonly kind: 'rejection';
			readonly reason: unknown;
	  };

export type Report = (caught: Caught) => void;

// The notice a browser dispatches as an `error` event when a ResizeObserver's callback changed the
// layout and the rest of its notifications went to the next frame: nothing was thrown, so it comes
// with no error, and nothing is wrong. Browsers word it as the first today, and older ones as the
// second.
const RESIZE_LOOP =
	/^ResizeObserver loop (?:completed with undelivered notifications|limit exceeded)\.?$/;

// The object Firefox for iOS, and Brave for iOS, built on its code, defines for the scripts it
// injects into every page, reader mode's among them. One that runs before the object is there
// throws in the page, as the page's own code at its line 1, though the app's code never names it.
const INJECTED_BY_BROWSER = /__firefox__/;

/** Whether an uncaught error was thrown by a script the browser injected, not by the app. */
const injectedByBrowser = (error: unknown, message: string): boolean =>
	INJECTED_BY_BROWSER.test(message) ||
	(error instanceof Error && INJECTED_BY_BROWSER.test(error.message));

export interface Catcher {
	/** Gives `report` what was kept, and from then on each error as it's caught. */
	handOver(report: Report): void;
}

/** Starts catching the errors that reach `target`, the page's window. */
export function catchErrors(target: EventTarget): Catcher {
	const kept: Caught[] = [];
	let report: Report | undefined;
	const take = (caught: Caught): void => {
		if (report) report(caught);
		else if (kept.length < REPORTS_PER_PAGE) kept.push(caught);
	};
	target.addEventListener('error', (event) => {
		const { error, message, filename, lineno, colno } = event as ErrorEvent;
		if (error == null && RESIZE_LOOP.test(message)) return;
		if (injectedByBrowser(error, message)) return;
		take({ kind: 'error', error, message, file: filename, line: lineno, column: colno });
	});
	target.addEventListener('unhandledrejection', (event) => {
		take({ kind: 'rejection', reason: (event as PromiseRejectionEvent).reason });
	});
	return {
		handOver(next) {
			report = next;
			for (const caught of kept.splice(0)) next(caught);
		},
	};
}
