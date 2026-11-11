// Sharing a finished Daily Trivia's result from its buttons, with fakes of the platform: the
// platform's own share, and "Share" copying where it has none; "Copy" everywhere; each asked for
// straight from the press; and the line under the buttons, which says it copied, it couldn't, or
// the platform's failure, and nothing for a share or a closed sheet or dialog.
import {
	UNAVAILABLE,
	type Capability,
	type MessageKey,
	type TextClipboard,
	type TextShare,
	type TextShareOutcome,
} from '@partydita/core';
import { describe, expect, it } from 'vitest';
import { createDailySharing, type Said } from './dailySharing';

const TEXT = 'Partydita · Daily Trivia #14';

/** A share whose answers the test gives, as Discord's dialog or the browser's sheet would. */
function textShare(label: MessageKey, failure: MessageKey) {
	const given: string[] = [];
	const answers: ((outcome: TextShareOutcome) => void)[] = [];
	const share: Capability<TextShare> = {
		available: true,
		label,
		failure,
		share(text) {
			given.push(text);
			return new Promise((resolve) => void answers.push(resolve));
		},
	};
	return { share, given, answer: (outcome: TextShareOutcome, at = 0) => answers[at]?.(outcome) };
}

/** A clipboard whose answers the test gives. */
function clipboard() {
	const given: string[] = [];
	const answers: ((copied: boolean) => void)[] = [];
	const copy: Capability<TextClipboard> = {
		available: true,
		copy(text) {
			given.push(text);
			return new Promise((resolve) => void answers.push(resolve));
		},
	};
	return { copy, given, answer: (copied: boolean, at = 0) => answers[at]?.(copied) };
}

function sharingWith(share: Capability<TextShare>, copy: Capability<TextClipboard>) {
	const sharing = createDailySharing({ textShare: share, clipboard: copy });
	const seen: Said[] = [];
	sharing.subscribe((said) => seen.push(said));
	return { sharing, seen };
}

const settled = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('createDailySharing', () => {
	it('offers the platform’s share, by its words, and “Copy”', () => {
		const { sharing } = sharingWith(
			textShare('share.onDiscord', 'share.discordFailed').share,
			clipboard().copy,
		);
		expect(sharing.shareLabel).toBe('share.onDiscord');
		expect(sharing.copies).toBe(true);
	});

	it('offers “Share” that copies, and “Copy”, where the platform has no share', () => {
		const { sharing } = sharingWith(UNAVAILABLE, clipboard().copy);
		expect(sharing.shareLabel).toBe('share.share');
		expect(sharing.copies).toBe(true);
	});

	it('offers nothing where the platform can neither share nor copy', () => {
		const { sharing } = sharingWith(UNAVAILABLE, UNAVAILABLE);
		expect(sharing.shareLabel).toBeNull();
		expect(sharing.copies).toBe(false);
		sharing.share(TEXT);
		sharing.copy(TEXT);
		expect(sharing.state).toBeNull();
	});

	it('shares straight from the press, and says nothing once the dialog or the sheet took it', async () => {
		for (const outcome of ['dialog', 'shared'] as const) {
			const platform = textShare('share.onDiscord', 'share.discordFailed');
			const copying = clipboard();
			const { sharing, seen } = sharingWith(platform.share, copying.copy);
			sharing.share(TEXT);
			// Nothing awaited before the platform's call.
			expect(platform.given).toEqual([TEXT]);
			platform.answer(outcome);
			await settled();
			expect(seen).toEqual([null]);
			expect(copying.given).toEqual([]);
		}
	});

	it('says nothing for a closed sheet or dialog', async () => {
		const platform = textShare('share.share', 'share.failed');
		const { sharing, seen } = sharingWith(platform.share, clipboard().copy);
		sharing.share(TEXT);
		platform.answer('cancelled');
		await settled();
		expect(seen).toEqual([null]);
	});

	it('says the platform’s line where its share failed, which points to “Copy”', async () => {
		for (const [label, failure] of [
			['share.onDiscord', 'share.discordFailed'],
			['share.share', 'share.failed'],
		] as const) {
			const platform = textShare(label, failure);
			const { sharing, seen } = sharingWith(platform.share, clipboard().copy);
			sharing.share(TEXT);
			platform.answer('failed');
			await settled();
			expect(seen).toEqual([null, failure]);
		}
	});

	it('copies straight from “Copy”, and says it copied or couldn’t', async () => {
		const copying = clipboard();
		const { sharing, seen } = sharingWith(
			textShare('share.share', 'share.failed').share,
			copying.copy,
		);
		sharing.copy(TEXT);
		expect(copying.given).toEqual([TEXT]);
		copying.answer(true);
		await settled();
		expect(seen.at(-1)).toBe('daily.copied');
		sharing.copy(TEXT);
		expect(copying.given).toEqual([TEXT, TEXT]);
		// The line clears as it's pressed again, so that screen readers hear the next.
		expect(seen.at(-1)).toBeNull();
		copying.answer(false, 1);
		await settled();
		expect(seen.at(-1)).toBe('daily.copyFailed');
	});

	it('copies straight from “Share” where the platform has no share, and says how it went', async () => {
		const copying = clipboard();
		const { sharing, seen } = sharingWith(UNAVAILABLE, copying.copy);
		sharing.share(TEXT);
		expect(copying.given).toEqual([TEXT]);
		copying.answer(true);
		await settled();
		expect(seen.at(-1)).toBe('daily.copied');
		sharing.share(TEXT);
		copying.answer(false, 1);
		await settled();
		expect(seen.at(-1)).toBe('daily.copyFailed');
	});

	it('clears the last line as either is pressed again', async () => {
		const platform = textShare('share.share', 'share.failed');
		const copying = clipboard();
		const { sharing, seen } = sharingWith(platform.share, copying.copy);
		sharing.copy(TEXT);
		copying.answer(true);
		await settled();
		expect(seen.at(-1)).toBe('daily.copied');
		sharing.share(TEXT);
		expect(seen.at(-1)).toBeNull();
		platform.answer('shared');
		await settled();
		expect(seen.at(-1)).toBeNull();
	});

	it('asks for no second share while one is on its way, as its sheet may still be open', async () => {
		const platform = textShare('share.share', 'share.failed');
		const { sharing } = sharingWith(platform.share, clipboard().copy);
		sharing.share(TEXT);
		sharing.share(TEXT);
		expect(platform.given).toEqual([TEXT]);
		platform.answer('cancelled');
		await settled();
		sharing.share(TEXT);
		expect(platform.given).toEqual([TEXT, TEXT]);
	});

	it('says only how the last press went', async () => {
		const platform = textShare('share.onDiscord', 'share.discordFailed');
		const copying = clipboard();
		const { sharing, seen } = sharingWith(platform.share, copying.copy);
		sharing.share(TEXT);
		sharing.copy(TEXT);
		copying.answer(true);
		await settled();
		expect(seen.at(-1)).toBe('daily.copied');
		// The dialog's failure comes after the copy that followed it.
		platform.answer('failed');
		await settled();
		expect(seen.at(-1)).toBe('daily.copied');
	});
});
