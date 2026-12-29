// Keeps the screen on while an event's page shows, where the browser can: a phone that sleeps misses
// the next question, and a big screen that sleeps, all of them. A browser lets go of it as the page
// hides, so it's asked for again as it shows.
interface WakeLocks {
	request(type: 'screen'): Promise<unknown>;
}

export function keepAwake({
	navigator,
	document,
}: {
	readonly navigator: Navigator;
	readonly document: Document;
}): void {
	const locks = (navigator as { readonly wakeLock?: WakeLocks }).wakeLock;
	if (locks === undefined) return;
	const ask = (): void => {
		// Refused with little battery: the page goes on without it.
		if (document.visibilityState === 'visible') locks.request('screen').catch(() => undefined);
	};
	document.addEventListener('visibilitychange', ask);
	ask();
}
