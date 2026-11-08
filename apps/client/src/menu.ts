// Whether a menu over the screen, such as the graphics menu or the account screen, is open, as a
// store. While it is, Back closes it before it goes back anywhere else, and the screen's own action
// waits. A layer inside it, such as a confirmation, may take Back first.

export interface Menu {
	/** A store's subscribe: calls `run` with whether it's open, now and on every change. */
	subscribe(run: (open: boolean) => void): () => void;
	readonly open: boolean;
	setOpen(open: boolean): void;
	/**
	 * Back (Escape, B): goes to the last layer that claimed it, if any, or else closes the menu, if
	 * it's open, and says whether it was.
	 */
	back(): boolean;
	/**
	 * Lets a layer inside the open menu, such as a confirmation, take Back while it shows: Back
	 * calls `onBack` rather than close the menu. Returns the function that gives it up.
	 */
	claimBack(onBack: () => void): () => void;
}

export function createMenu(): Menu {
	let open = false;
	const runs = new Set<(open: boolean) => void>();
	// In the order they claimed it: the last one takes Back.
	const claims: { readonly onBack: () => void }[] = [];
	const setOpen = (next: boolean): void => {
		if (next === open) return;
		open = next;
		for (const run of [...runs]) run(open);
	};
	return {
		subscribe(run) {
			// Its own entry, so that subscribing the same function twice ends only one of them.
			const entry = (value: boolean): void => run(value);
			runs.add(entry);
			entry(open);
			return () => {
				runs.delete(entry);
			};
		},
		get open() {
			return open;
		},
		setOpen,
		back() {
			if (!open) return false;
			const claim = claims[claims.length - 1];
			if (claim) claim.onBack();
			else setOpen(false);
			return true;
		},
		claimBack(onBack) {
			// Its own entry, so that claiming with the same function twice gives up only one of them.
			const claim = { onBack };
			claims.push(claim);
			return () => {
				const index = claims.indexOf(claim);
				if (index >= 0) claims.splice(index, 1);
			};
		},
	};
}
