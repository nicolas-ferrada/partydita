// The Daily Trivia's screen drawn to HTML as it mounts, under its frame's shape or after: while the
// frame's one shape stands for it, nothing of its own, neither a second shape nor its words, nor
// what came, which shows once the frame's shape goes, fading in once; once it showed, a wait of its
// own, as after "Try again", has its own shape and words.
import { LOCALES, translator } from '@partydita/core';
import { createRawSnippet } from 'svelte';
import { render } from 'svelte/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { DailyChannel } from './dailyChannel';
import type { DailyShareWays } from './dailySharing';
import type { DailyCard, DailyStatusStore } from './dailyStatus';
import DailyScreen from './DailyScreen.svelte';
import { TODAY } from './fixtures';

const t = translator('en');

const SHAPE = createRawSnippet(() => ({ render: () => '<span class="start-shape"></span>' }));

const statusOf = (card: DailyCard): DailyStatusStore => ({
	subscribe: (run) => {
		run(card);
		return () => {};
	},
	state: card,
	ask: () => new Promise(() => {}),
	finished: () => {},
	off: () => {},
});

const SHARE: DailyShareWays = {
	origin: 'https://partydita.com',
	textShare: { available: false },
	clipboard: { available: false },
};

// Outside an Activity: no instance, and no offer.
const CHANNEL: DailyChannel = {
	subscribe: (run) => {
		run({ kind: 'none' });
		return () => {};
	},
	state: { kind: 'none' },
	ask: () => {},
	open: () => {},
	close: () => {},
};

function draw(card: DailyCard, covered?: boolean): string {
	return render(DailyScreen, {
		props: {
			i18n: { locale: 'en', offered: LOCALES, t, setLocale() {} },
			session: { send: <T>() => new Promise<T>(() => {}), renew: () => Promise.resolve(true) },
			shop: { earned: () => {} },
			status: statusOf(card),
			share: SHARE,
			instance: () => Promise.resolve(undefined),
			channel: CHANNEL,
			onMaintenance: () => {},
			onTerms: () => {},
			onWaiting: () => {},
			onHeld: () => {},
			shape: SHAPE,
			...(covered === undefined ? {} : { covered }),
		},
	}).body.replace(/<!--.*?-->/g, '');
}

describe('the Daily Trivia’s screen as it mounts', () => {
	// Its play's clocks are the page's.
	beforeEach(() => vi.stubGlobal('window', globalThis));
	afterEach(() => vi.unstubAllGlobals());

	it('draws nothing of its own while its frame’s shape stands for it, today’s status on its way or there', () => {
		for (const card of [{ kind: 'unknown' }, { kind: 'today', status: TODAY }] as const) {
			const html = draw(card, true);
			expect(html, card.kind).not.toContain('start-shape');
			expect(html, card.kind).not.toContain(t('daily.loading'));
			expect(html, card.kind).not.toContain(t('daily.play'));
			expect(html.trim(), card.kind).toBe('');
		}
	});

	it('waits with its own shape and words once it showed, and shows its start once there', () => {
		const coming = draw({ kind: 'unknown' }, false);
		expect(coming).toContain('start-shape');
		expect(coming).toContain(t('daily.loading'));
		const start = draw({ kind: 'today', status: TODAY });
		expect(start).toContain(t('daily.play'));
		expect(start).not.toContain('start-shape');
	});
});
