// Runs in the page, from before its own code: keeps the first tier the 3D plaza's canvas says it
// draws at, so that the check reads it whenever the page is free to answer, rather than race the
// plaza's busiest seconds, right after its first frame.

/** What the recorder reads and writes of the page's globals. The tools are typed without the DOM. */
export interface TierGlobals {
	readonly document: {
		querySelector(selector: string): { getAttribute(name: string): string | null } | null;
	};
	readonly MutationObserver: new (callback: () => void) => {
		observe(
			target: unknown,
			options: { subtree: boolean; childList: boolean; attributeFilter: string[] },
		): void;
		disconnect(): void;
	};
	firstTier?: string;
}

/**
 * Keeps in `firstTier` the first data-tier of the element `selector` names, as soon as there is
 * one: before the plaza's first frame, since the plaza sets it before drawing. Self-contained,
 * since Playwright runs its source in the page.
 */
export function recordFirstTier(selector: string): void {
	const page = globalThis as unknown as TierGlobals;
	const read = (): boolean => {
		const tier = page.document.querySelector(selector)?.getAttribute('data-tier');
		if (tier === null || tier === undefined) return false;
		page.firstTier = tier;
		return true;
	};
	if (read()) return;
	const observer = new page.MutationObserver(() => {
		if (read()) observer.disconnect();
	});
	observer.observe(page.document, {
		subtree: true,
		childList: true,
		attributeFilter: ['data-tier'],
	});
}
