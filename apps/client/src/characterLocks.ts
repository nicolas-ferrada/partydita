// What "Your character" says of what the player can't wear yet, as the server's shop has it: each
// choice's lock, and how one that no coins buy is gotten, in words. The prices, ranks, achievements
// and events are the shop's: nothing here decides one.
import type { MessageKey } from '@partydita/core';
import {
	RANKS,
	readAchievementId,
	shopItem,
	type AchievementId,
	type Rank,
	type Shop,
} from '@partydita/protocol';
import type { I18n } from '@partydita/ui';
import { achievementName } from './profile/achievementTexts';
import { rankName } from './profile/level';
import { coinsOf } from './profile/numbers';

/** The events the contract names, which give an item to whoever takes part. */
export const COSMETIC_EVENTS = ['night_winner', 'holiday_night'] as const;

export type CosmeticEvent = (typeof COSMETIC_EVENTS)[number];

const isEvent = (value: string | undefined): value is CosmeticEvent =>
	COSMETIC_EVENTS.some((event) => event === value);

/** Why a choice can't be worn yet. */
export type Lock =
	/** Sold for this many coins. */
	| { readonly kind: 'price'; readonly price: number }
	/** Worn from this rank up, never sold. */
	| { readonly kind: 'rank'; readonly rank: Rank }
	/** Worn once this achievement is done, never sold. */
	| { readonly kind: 'achievement'; readonly achievement: AchievementId }
	/** Given at this event, never sold. */
	| { readonly kind: 'event'; readonly event: CosmeticEvent }
	/** Gotten some way this app doesn't know, as a newer server's. */
	| { readonly kind: 'closed' };

/** A lock that no coins open: a rank's, an achievement's, an event's, or one this app doesn't know. */
export type EarnedLock = Exclude<Lock, { readonly kind: 'price' }>;

const isRank = (value: string | undefined): value is Rank =>
	RANKS.some(({ rank }) => rank === value);

/** The lock on `item`, or none where the player may wear it: free, owned, their rank's or achievement's. */
export function lockOf(shop: Shop | undefined, item: string): Lock | undefined {
	const line = shopItem(shop, item);
	if (line === undefined || line.wearable) return undefined;
	if (line.price !== undefined) return { kind: 'price', price: line.price };
	if (isRank(line.rank)) return { kind: 'rank', rank: line.rank };
	const achievement = line.achievement === undefined ? null : readAchievementId(line.achievement);
	if (achievement !== null) return { kind: 'achievement', achievement };
	if (isEvent(line.event)) return { kind: 'event', event: line.event };
	return { kind: 'closed' };
}

/** What a lock is in words, for screen readers, after its choice's name. */
export function lockWords(i18n: Pick<I18n, 't'>, lock: Lock): string {
	if (lock.kind === 'price') return coinsOf(i18n, lock.price);
	if (lock.kind === 'rank') return i18n.t('account.itemRank', { rank: rankName(i18n, lock.rank) });
	if (lock.kind === 'achievement') {
		return i18n.t('account.itemAchievement', {
			achievement: achievementName(i18n, lock.achievement),
		});
	}
	if (lock.kind === 'event') return i18n.t(EVENT_WORDS[lock.event]);
	return i18n.t('account.notSold');
}

/** How a piece that no coins buy is gotten, in a sentence: the rank, the achievement or the event. */
export function earnedLine(i18n: Pick<I18n, 't'>, lock: EarnedLock): string {
	if (lock.kind === 'rank') return i18n.t('account.rankEarns', { rank: rankName(i18n, lock.rank) });
	if (lock.kind === 'achievement') {
		return i18n.t('account.achievementEarns', {
			achievement: achievementName(i18n, lock.achievement),
		});
	}
	if (lock.kind === 'event') return i18n.t(EVENT_LINES[lock.event]);
	return i18n.t('account.notSold');
}

const EVENT_WORDS = {
	night_winner: 'account.itemEvent.night_winner',
	holiday_night: 'account.itemEvent.holiday_night',
} as const satisfies Record<CosmeticEvent, MessageKey>;

const EVENT_LINES = {
	night_winner: 'account.eventGives.night_winner',
	holiday_night: 'account.eventGives.holiday_night',
} as const satisfies Record<CosmeticEvent, MessageKey>;
