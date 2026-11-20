// The Shop over the gestures' sheet: a press on a gesture the player doesn't own opens it there, on
// that gesture, which the Shop shows picked on its gestures' tab. While it shows, Back (Escape, B)
// closes it, as its round Back and a save do, back to the sheet under it, which kept the focus where
// the press left it. The sheet closing takes it away too, so that the sheet opens again on its own.
import type { Readable } from '@partydita/game-kit';
import type { PlazaGesture } from '@partydita/protocol';
import { createStore } from './gameHost/store';
import type { Menu } from './menu';

export interface MomentsShop extends Readable<PlazaGesture | null> {
	/** Opens the Shop over the open sheet, on `gesture`: nothing where the sheet is closed. */
	open(gesture: PlazaGesture): void;
	/** Closes it, back to the sheet. */
	close(): void;
}

export function createMomentsShop(
	sheet: Pick<Menu, 'subscribe' | 'open' | 'claimBack'>,
): MomentsShop {
	const store = createStore<PlazaGesture | null>(null);
	// Back, which the Shop takes from the sheet while it shows.
	let giveBack: (() => void) | undefined;
	const close = (): void => {
		giveBack?.();
		giveBack = undefined;
		store.set(null);
	};
	sheet.subscribe((open) => {
		if (!open) close();
	});
	return {
		subscribe: store.subscribe,
		get state() {
			return store.state;
		},
		open(gesture) {
			if (!sheet.open) return;
			giveBack ??= sheet.claimBack(close);
			store.set(gesture);
		},
		close,
	};
}
