// Sharing a finished Daily Trivia's result from its buttons, as a store of the line under them: the
// platform's own share, or "Share" that copies where the platform has none, and "Copy". Each press
// asks the platform straight away, with nothing awaited before its call, since a browser shares or
// copies only right after a press. A copy says whether it copied, and a failed share says the
// platform's line, which points to "Copy"; a share, or a sheet or dialog closed without one, says
// nothing, as Discord's dialog says itself how it went.
import type { Capability, MessageKey, TextClipboard, TextShare } from '@partydita/core';
import type { Readable } from '@partydita/game-kit';
import { createStore } from '../gameHost/store';

/** What sharing a finished play's result needs: where its page is, and the platform's ways. */
export interface DailyShareWays {
	/** The site's public origin, which the day's page is linked at. */
	readonly origin: string;
	readonly textShare: Capability<TextShare>;
	readonly clipboard: Capability<TextClipboard>;
}

/** The line under the buttons: how the last press went, or nothing to say. */
export type Said = MessageKey | null;

export interface DailySharing extends Readable<Said> {
	/** The share button's words, or null where the platform can neither share nor copy. */
	readonly shareLabel: MessageKey | null;
	/** Whether "Copy" is offered. */
	readonly copies: boolean;
	/** Shares `text` the platform's way, or copies it where it has none, from the press. */
	share(text: string): void;
	/** Copies `text`, from the press. */
	copy(text: string): void;
}

export function createDailySharing({
	textShare,
	clipboard,
}: Pick<DailyShareWays, 'textShare' | 'clipboard'>): DailySharing {
	const store = createStore<Said>(null);
	// Only the last press says how it went.
	let presses = 0;
	// A share on its way: a second press waits for it, as its sheet may still be open.
	let sharing = false;

	// Clears the last line as a press asks, so that screen readers hear the next one, even the same.
	const pressed = (): number => {
		presses += 1;
		store.set(null);
		return presses;
	};
	const settle = (press: number, said: Said): void => {
		if (press === presses) store.set(said);
	};

	const copy = (text: string): void => {
		if (!clipboard.available) return;
		const asked = clipboard.copy(text);
		const press = pressed();
		void asked.then((copied) => settle(press, copied ? 'daily.copied' : 'daily.copyFailed'));
	};

	return {
		subscribe: store.subscribe,
		get state() {
			return store.state;
		},
		shareLabel: textShare.available ? textShare.label : clipboard.available ? 'share.share' : null,
		copies: clipboard.available,
		share(text) {
			if (!textShare.available) {
				copy(text);
				return;
			}
			if (sharing) return;
			sharing = true;
			const asked = textShare.share(text);
			const press = pressed();
			void asked.then((outcome) => {
				sharing = false;
				settle(press, outcome === 'failed' ? textShare.failure : null);
			});
		},
		copy,
	};
}
