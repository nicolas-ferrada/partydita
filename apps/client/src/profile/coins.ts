// How many coins, in words, in the language on screen. A module of its own, so that the gestures'
// sheet, which the entry carries, says a price without the profile's other numbers.
import type { I18n } from '@partydita/ui';

/** "120 coins", or "1 coin". */
export function coinsOf(i18n: Pick<I18n, 't'>, coins: number): string {
	return coins === 1 ? i18n.t('profile.coinsOne') : i18n.t('profile.coins', { count: coins });
}
