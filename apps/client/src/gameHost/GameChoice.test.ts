// The table's choice drawn to HTML once the table shows it, for what heads its lobby between games:
// the offer to have the Daily Trivia arrive in the Activity's channel, to the host and to everyone
// else, once the night played three games and where it's offered at all.
import { LOCALES, translator, type Locale, type RoomConnection } from '@partydita/core';
import type { RoomSnapshot } from '@partydita/core';
import type { RoomPlayer } from '@partydita/protocol';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import type { ChannelOffer } from '../daily/dailyChannel';
import { nightChannelOf } from '../daily/fixtures';
import { fakeCard } from './fakeCard';
import GameChoice from './GameChoice.svelte';
import type { LaunchedLobby } from './lobby';
import { listedGames } from './registry';

const LUNA = 'p-luna';
const SOL = 'p-sol';
const OFFERED: ChannelOffer = { kind: 'offered', opening: false, failure: null };

const player = (id: string, name: string): RoomPlayer => ({
	id,
	name,
	role: 'player',
	platform: 'web',
	avatar: null,
	character: null,
	level: 1,
});

/** Luna's and Sol's lobby, `played` games into the night, as `you` sees it. */
function room(played: number, you: string): RoomSnapshot {
	return {
		you,
		seq: 7,
		view: {
			id: 'room-8c1f2e',
			code: 'QX7P',
			seq: 7,
			step: 0,
			hostId: LUNA,
			contentLocale: 'en',
			players: [player(LUNA, 'Luna'), player(SOL, 'Sol')],
			selectedGame: { id: 'hidden_word', options: {} },
			game: null,
			lastResult: null,
			session: { played, since: null, awardsFrom: 5 },
			audience: {
				top: [],
				last: null,
				invite: null,
				first: false,
				count: 0,
				hands: [],
				seats: 0,
				hostPicks: false,
			},
		},
		private: null,
		online: [LUNA, SOL],
	};
}

const WORDS = listedGames({
	hidden_word: {
		name: { en: 'Secret word', es: '[es] Secret word', pt: '[pt] Secret word' },
		card: fakeCard('Find it'),
		load: () => new Promise(() => {}),
		available: true,
	},
});

function draw(
	played: number,
	offer: ChannelOffer,
	{ you = LUNA, locale = 'en' }: { you?: string; locale?: Locale } = {},
): string {
	const launched: LaunchedLobby = {
		subscribe(run) {
			run('shown');
			return () => {};
		},
		state: 'shown',
		attach: () => () => {},
		retry() {},
	};
	return render(GameChoice, {
		props: {
			i18n: { locale, offered: LOCALES, t: translator(locale), setLocale() {} },
			games: WORDS,
			room: room(played, you),
			live: true,
			connection: {} as RoomConnection,
			launch: () => launched,
			nightChannel: nightChannelOf(offer),
			relaunch: {
				available: true,
				label: 'newVersion.reload',
				missingGame: 'newVersion.missingGame',
				run() {},
			},
		},
	}).body;
}

describe('the offer of the Daily Trivia for the Activity’s channel', () => {
	const t = translator('en');

	it('shows to the host and to everyone else from the third game on, with who can add it', () => {
		for (const you of [LUNA, SOL]) {
			const html = draw(3, OFFERED, { you });
			expect(html).toContain(t('daily.channelNightAsk'));
			expect(html).toContain('Whoever manages the server adds it.');
			expect(html).toContain(t('daily.channelNightAdd'));
			expect(html).toContain(`aria-label="${t('daily.channelClose')}"`);
		}
	});

	it('says it in Spanish and Portuguese', () => {
		for (const locale of ['es', 'pt'] as const) {
			const html = draw(3, OFFERED, { locale });
			expect(html).toContain(translator(locale)('daily.channelNightAsk'));
			expect(html).toContain(translator(locale)('daily.channelNightAdd'));
		}
	});

	it('shows nothing before the third game, nor where it isn’t offered or was closed', () => {
		expect(draw(2, OFFERED)).not.toContain(t('daily.channelNightAsk'));
		expect(draw(3, { kind: 'none' })).not.toContain(t('daily.channelNightAsk'));
	});
});
