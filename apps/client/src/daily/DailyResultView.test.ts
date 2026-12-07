// A finished Daily Trivia's whole result drawn to HTML, as the server sent it, on a fake clock: its
// head, the buttons that share it, when the next day's comes, the offer to bring the Daily Trivia
// to the Activity's channel where it's offered, the player's stats with today's bar marked, and
// each question with its answer, the player's own wrong one, "No answer" where the time ran out,
// and right or wrong alone where the pick isn't known; from the play's result and from today's
// status, in English and from the Spanish texts.
import {
	UNAVAILABLE,
	offeredLocales,
	translator,
	type Capability,
	type Locale,
	type TextShare,
} from '@partydita/core';
import type { DailyResult } from '@partydita/protocol';
import { render } from 'svelte/server';
import { describe, expect, it, vi } from 'vitest';
import type { ChannelOffer, DailyChannel } from './dailyChannel';
import { finishedOfResult, finishedOfStatus, type DailyFinished } from './dailyFinished';
import DailyResultView from './DailyResultView.svelte';
import type { DailyShareWays } from './dailySharing';
import { statusAfter } from './dailyStatus';
import { RESULT } from './fixtures';

// In the test build's languages, Portuguese among them.
const i18nIn = (locale: Locale) => ({
	t: translator(locale),
	locale,
	offered: offeredLocales('pt'),
});
const es = translator('es');
// 5 h 12 min before the day's end.
const NOW = RESULT.endsAt - (5 * 60 + 12) * 60_000;

// Discord's: its own dialog, and copying.
const IN_DISCORD: DailyShareWays = {
	origin: 'https://partydita.com',
	textShare: {
		available: true,
		label: 'share.onDiscord',
		failure: 'share.discordFailed',
		share: () => Promise.resolve('dialog'),
	},
	clipboard: { available: true, copy: () => Promise.resolve(true) },
};

/** The offer to bring it to the Activity's channel, as it stands. */
const channelOf = (offer: ChannelOffer): DailyChannel => ({
	subscribe: (run) => {
		run(offer);
		return () => {};
	},
	state: offer,
	ask: vi.fn(),
	open: vi.fn(),
	close: vi.fn(),
});

const NOT_OFFERED = channelOf({ kind: 'none' });
const OFFERED = channelOf({ kind: 'offered', opening: false, failure: null });

function draw(
	finished: DailyFinished,
	locale: Locale = 'en',
	now = NOW,
	share: DailyShareWays = IN_DISCORD,
	channel: DailyChannel = NOT_OFFERED,
): string {
	return (
		render(DailyResultView, {
			props: { i18n: i18nIn(locale), finished, now: () => now, share, channel },
		})
			.body.replace(/<!--.*?-->/g, '')
			// Not a no-break space, which a number's format may hold.
			.replace(/[ \t\r\n]+/g, ' ')
	);
}

const text = (html: string) =>
	html
		.replace(/<[^>]+>/g, ' ')
		.replace(/\s+/g, ' ')
		.trim();

/** The stats' four numbers, each with its label. */
const numbers = (html: string) =>
	[...html.matchAll(/<dt[^>]*>(.*?)<\/dt>\s*<dd[^>]*>(.*?)<\/dd>/g)].map(([, label, value]) => [
		label,
		value,
	]);

/** The bars, the most right answers first: its label, its plays, its length and whether it's today's. */
const bars = (html: string) =>
	[
		...html.matchAll(
			/<li class="([^"]*)"><span class="of[^"]*">(.*?)<\/span>.*?<span class="bar[^"]*" style="width: ([^;"]+);?"><\/span>.*?<span class="plays[^"]*">(\d+)<\/span>/g,
		),
	].map(([, classes, label, width, plays]) => ({
		label,
		plays: Number(plays),
		width,
		today: (classes ?? '').includes('mine'),
	}));

/** The review's questions: how each is heard, and its lines. */
const reviewed = (html: string) =>
	[
		...html.matchAll(
			/<li[^>]*><span class="mark[^"]*" role="img" aria-label="([^"]+)">.*?<\/span> <div class="words[^"]*">(.*?)<\/div><\/li>/g,
		),
	].map(([, label, words]) => ({ label, lines: text(words ?? '') }));

const mixed: DailyResult = {
	...RESULT,
	results: RESULT.results.map((each, index) =>
		index === 1
			? { ...each, pick: 3, correct: 0, right: false, points: 0 }
			: index === 3
				? { ...each, pick: -2, correct: 2, right: false, points: null }
				: each,
	),
};

/** The buttons' words, in order. */
const buttons = (html: string) =>
	[...html.matchAll(/<button[^>]*>(.*?)<\/button>/g)].map(([, inside]) => text(inside ?? ''));

/** The line under the share's buttons. */
const shareLine = (html: string) => /<p class="said[^"]*" role="status">(.*?)<\/p>/.exec(html)?.[1];

describe('DailyResultView', () => {
	it('offers the platform’s share, by its words, and “Copy”, under the head, with nothing said yet', () => {
		const html = draw(finishedOfResult(RESULT));
		expect(buttons(html)).toEqual(['Share on Discord', 'Copy']);
		expect(shareLine(html)).toBe('');
		const words = text(html);
		expect(words.indexOf('🔥 Streak: 4 days')).toBeLessThan(words.indexOf('Share on Discord'));
		expect(words.indexOf('Copy')).toBeLessThan(words.indexOf('#15 comes in'));
	});

	it('offers “Share”, which copies, and “Copy” where the platform has no share', () => {
		const web: DailyShareWays = { ...IN_DISCORD, textShare: UNAVAILABLE };
		expect(buttons(draw(finishedOfResult(RESULT), 'en', NOW, web))).toEqual(['Share', 'Copy']);
		const sheet: Capability<TextShare> = {
			available: true,
			label: 'share.share',
			failure: 'share.failed',
			share: () => Promise.resolve('shared'),
		};
		expect(
			buttons(draw(finishedOfResult(RESULT), 'en', NOW, { ...IN_DISCORD, textShare: sheet })),
		).toEqual(['Share', 'Copy']);
	});

	it('offers neither where the platform can neither share nor copy', () => {
		const none: DailyShareWays = { ...IN_DISCORD, textShare: UNAVAILABLE, clipboard: UNAVAILABLE };
		const html = draw(finishedOfResult(RESULT), 'en', NOW, none);
		expect(buttons(html)).toEqual([]);
		expect(shareLine(html)).toBeUndefined();
	});

	it('offers them on the result as the screen opens on it again too, and in Spanish', () => {
		expect(buttons(draw(finishedOfStatus(statusAfter(RESULT))))).toEqual([
			'Share on Discord',
			'Copy',
		]);
		expect(buttons(draw(finishedOfResult(RESULT), 'es'))).toEqual([
			es('share.onDiscord'),
			es('daily.copy'),
		]);
		expect(
			buttons(draw(finishedOfResult(RESULT), 'es', NOW, { ...IN_DISCORD, textShare: UNAVAILABLE })),
		).toEqual([es('share.share'), es('daily.copy')]);
	});

	it('says when the next day’s comes, on the device’s clock, to the day’s end the server gave', () => {
		expect(text(draw(finishedOfResult(RESULT)))).toContain('#15 comes in 5 h 12 min');
		const lastHour = RESULT.endsAt - 12 * 60_000;
		expect(text(draw(finishedOfResult(RESULT), 'en', lastHour))).toContain('#15 comes in 12 min');
	});

	it('shows the player’s stats as the server counted them', () => {
		const html = draw(finishedOfResult(RESULT));
		expect(text(html)).toContain('Your stats');
		// 10 plays, 2 of them with every question right.
		expect(numbers(html)).toEqual([
			['Played', '10'],
			['5 of 5', '20%'],
			['Streak', '4'],
			['Best streak', '6'],
		]);
	});

	it('draws a bar for each number of right answers, the most first, today’s marked', () => {
		// [0, 1, 1, 3, 2, 2], today 4 right.
		expect(bars(draw(finishedOfResult(RESULT)))).toEqual([
			{ label: '5 of 5', plays: 2, width: 'max(4px, 66.66666666666666%)', today: false },
			{ label: '4 of 5', plays: 2, width: 'max(4px, 66.66666666666666%)', today: true },
			{ label: '3 of 5', plays: 3, width: 'max(4px, 100%)', today: false },
			{ label: '2 of 5', plays: 1, width: 'max(4px, 33.33333333333333%)', today: false },
			{ label: '1 of 5', plays: 1, width: 'max(4px, 33.33333333333333%)', today: false },
			{ label: '0 of 5', plays: 0, width: 'max(4px, 0%)', today: false },
		]);
	});

	it('reviews each question with its answer, the player’s own wrong one, and none where the time ran out', () => {
		expect(reviewed(draw(finishedOfResult(mixed)))).toEqual([
			{ label: 'Question 1: right', lines: 'Category 1 Question text 1? Answer: A1' },
			{
				label: 'Question 2: wrong',
				lines: 'Category 2 Question text 2? Answer: A2 Your answer: D2',
			},
			// The time ran out.
			{ label: 'Question 3: wrong', lines: 'Category 3 Question text 3? Answer: B3 No answer' },
			// Answered before a resume: wrong alone.
			{ label: 'Question 4: wrong', lines: 'Category 4 Question text 4? Answer: C4' },
			{ label: 'Question 5: right', lines: 'Category 5 Question text 5? Answer: A5' },
		]);
		expect(text(draw(finishedOfResult(mixed)))).toContain('The questions');
	});

	it('shows the same from today’s status as the screen opens on it again, with no pick and nothing it gave', () => {
		const html = draw(finishedOfStatus(statusAfter(RESULT)));
		expect(text(html)).toContain('4/5 · 3,870 pts');
		expect(text(html)).toContain('#15 comes in 5 h 12 min');
		expect(text(html)).not.toContain('XP');
		expect(bars(html).find(({ today }) => today)?.label).toBe('4 of 5');
		expect(reviewed(html).map(({ lines }) => lines)).toEqual([
			'Category 1 Question text 1? Answer: A1',
			'Category 2 Question text 2? Answer: A2',
			'Category 3 Question text 3? Answer: B3',
			'Category 4 Question text 4? Answer: A4',
			'Category 5 Question text 5? Answer: A5',
		]);
	});

	it('says it in Spanish', () => {
		const html = draw(finishedOfResult(mixed), 'es');
		const words = text(html);
		expect(words).toContain(
			es('daily.nextIn', { day: 15, time: es('daily.hoursMinutes', { hours: 5, minutes: 12 }) }),
		);
		expect(words).toContain(es('daily.stats'));
		expect(words).toContain(es('daily.review'));
		expect(numbers(html)).toEqual([
			[es('daily.statsPlayed'), '10'],
			[es('daily.statsPerfect', { total: 5 }), es('daily.percent', { percent: 20 })],
			[es('daily.statsStreak'), '4'],
			[es('daily.statsBest'), '6'],
		]);
		expect(bars(html)[0]?.label).toBe(es('daily.rightOf', { hits: 5, total: 5 }));
		expect(reviewed(html)[1]).toEqual({
			label: es('daily.wrong', { index: 2 }),
			lines: `Category 2 Question text 2? ${es('daily.answer', { answer: 'A2' })} ${es('daily.yours', { answer: 'D2' })}`,
		});
		expect(reviewed(html)[2]?.lines).toContain(es('daily.noAnswer'));
	});
});

describe('the offer to bring it to the Activity’s channel', () => {
	/** The offer's line under its button, which screen readers hear. */
	const offerLine = (html: string) =>
		/<section class="offer[^"]*".*?<p class="said[^"]*" role="status">(.*?)<\/p>/.exec(html)?.[1];

	it('shows under the share’s buttons and when the next comes, before the stats, where it’s offered', () => {
		const html = draw(finishedOfResult(RESULT), 'en', NOW, IN_DISCORD, OFFERED);
		const words = text(html);
		expect(words).toContain('Want the Daily Trivia to arrive here every day?');
		expect(buttons(html)).toEqual(['Share on Discord', 'Copy', '', 'Add it to this channel']);
		expect(html).toContain('aria-label="Don’t show this again"');
		expect(words.indexOf('#15 comes in')).toBeLessThan(words.indexOf('Want the Daily Trivia'));
		expect(words.indexOf('Add it to this channel')).toBeLessThan(words.indexOf('Your stats'));
		expect(offerLine(html)?.trim()).toBe('');
	});

	it('shows on the result as the screen opens on it again too', () => {
		const html = draw(finishedOfStatus(statusAfter(RESULT)), 'en', NOW, IN_DISCORD, OFFERED);
		expect(text(html)).toContain('Want the Daily Trivia to arrive here every day?');
	});

	it('draws nothing of it where it isn’t offered: outside an Activity, in a DM or a group, or closed', () => {
		const html = draw(finishedOfResult(RESULT));
		expect(html).not.toContain('class="offer');
		expect(text(html)).not.toContain('Want the Daily Trivia');
		expect(buttons(html)).toEqual(['Share on Discord', 'Copy']);
	});

	it('says why its last press failed', () => {
		const failed = channelOf({ kind: 'offered', opening: false, failure: 'failure.offline' });
		const html = draw(finishedOfResult(RESULT), 'en', NOW, IN_DISCORD, failed);
		expect(offerLine(html)?.trim()).toBe(translator('en')('failure.offline'));
	});

	it('says it in Spanish', () => {
		const html = draw(finishedOfResult(RESULT), 'es', NOW, IN_DISCORD, OFFERED);
		expect(text(html)).toContain(es('daily.channelAsk'));
		expect(buttons(html)).toContain(es('daily.channelAdd'));
		expect(html).toContain(`aria-label="${es('daily.channelClose')}"`);
	});
});
