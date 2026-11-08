// Whether a menu over the screen, such as the graphics menu or the account screen, is open, as a
// store. While it is, Back closes it before it goes back anywhere else, and the screen's own action
// waits.

export interface Menu {
	/** A store's subscribe: calls `run` with whether it's open, now and on every change. */
	subscribe(run: (open: boolean) => void): () => void;
	readonly open: boolean;
	setOpen(open: boolean): void;
	/** Back (Escape, B): closes the menu if it's open, and says whether it was. */
	back(): boolean;
}

export function createMenu(): Menu {
	let open = false;
	const runs = new Set<(open: boolean) => void>();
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
			setOpen(false);
			return true;
		},
	};
}
