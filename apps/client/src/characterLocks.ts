// What "Your character" says of what the player can't wear yet, as the server's shop has it: each
// choice's lock, and how to get the first locked part the character wears, which "Save" gives way
// to, in words. The prices, ranks, achievements and events are the shop's: nothing here decides one.
import type { MessageKey } from '@partydita/core';
import {
	characterItems,
	RANKS,
	readAchievementId,
	shopItem,
	type AchievementId,
	type Character,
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

/** How the player gets the part "Save" waits for. */
export type Way =
	/** Buying `item` with the coins they have. */
	| { readonly kind: 'buy'; readonly item: string; readonly price: number }
	/** Playing for `missing` more coins first. */
	| { readonly kind: 'short'; readonly missing: number }
	/** Reaching the rank, doing the achievement, or the event: a lock other than a price. */
	| Exclude<Lock, { readonly kind: 'price' }>;

/**
 * How to get the first part `character` wears that the player can't, in its body, accessory and
 * accent order, then each slot's in the key's, or none where they may wear all of it and save it.
 */
export function wayTo(shop: Shop | undefined, character: Character): Way | undefined {
	for (const item of characterItems(character)) {
		const lock = lockOf(shop, item);
		if (lock === undefined) continue;
		if (lock.kind !== 'price') return lock;
		const coins = shop?.coins ?? 0;
		return coins >= lock.price
			? { kind: 'buy', item, price: lock.price }
			: { kind: 'short', missing: lock.price - coins };
	}
	return undefined;
}

/** A lock's few words by its choice, for the eyes: the rank's, the achievement's or the event's name. */
export function lockLabel(i18n: Pick<I18n, 't'>, lock: Exclude<Lock, { kind: 'price' }>): string {
	if (lock.kind === 'rank') return rankName(i18n, lock.rank);
	if (lock.kind === 'achievement') return achievementName(i18n, lock.achievement);
	if (lock.kind === 'event') return i18n.t(EVENT_SHORT[lock.event]);
	return '';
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

/** How to get what "Save" waits for, where no coins buy it: the rank, the achievement or the event. */
export function earnedLine(
	i18n: Pick<I18n, 't'>,
	way: Exclude<Way, { kind: 'buy' } | { kind: 'short' }>,
): string {
	if (way.kind === 'rank') return i18n.t('account.rankEarns', { rank: rankName(i18n, way.rank) });
	if (way.kind === 'achievement') {
		return i18n.t('account.achievementEarns', {
			achievement: achievementName(i18n, way.achievement),
		});
	}
	if (way.kind === 'event') return i18n.t(EVENT_LINES[way.event]);
	return i18n.t('account.notSold');
}

const EVENT_SHORT = {
	night_winner: 'account.eventShort.night_winner',
	holiday_night: 'account.eventShort.holiday_night',
} as const satisfies Record<CosmeticEvent, MessageKey>;

const EVENT_WORDS = {
	night_winner: 'account.itemEvent.night_winner',
	holiday_night: 'account.itemEvent.holiday_night',
} as const satisfies Record<CosmeticEvent, MessageKey>;

const EVENT_LINES = {
	night_winner: 'account.eventGives.night_winner',
	holiday_night: 'account.eventGives.holiday_night',
} as const satisfies Record<CosmeticEvent, MessageKey>;
