// What the suspended screen says, in the language on screen: until when, as a date and time in the
// device's time zone, or for good; why, by the suspension's reason; and how to appeal, cut where the
// address goes, so that it sits as a link wherever each language puts it.
import { localeTag, type MessageKey } from '@partydita/core';
import type { Ban, BanReason } from '@partydita/protocol';
import type { I18n } from '@partydita/ui';

/** Where an appeal goes: the project's public contact address. */
export const APPEAL_ADDRESS = 'hello@partydita.com';

/** Why, by the reason the server gave. */
const WHY = {
	name: 'suspended.why.name',
	avatar: 'suspended.why.avatar',
	drawing: 'suspended.why.drawing',
	behavior: 'suspended.why.behavior',
	other: 'suspended.why.other',
} as const satisfies Readonly<Record<BanReason, MessageKey>>;

/** A piece of the appeal's line: its words, or the address, as a link. */
export type AppealPart = { readonly text: string } | { readonly address: string };

const ADDRESS = '{email}';

export interface SuspendedTexts {
	/** Until when, or for good. */
	readonly until: string;
	readonly why: string;
	readonly appeal: readonly AppealPart[];
}

/**
 * What the screen says of `ban`, at `now`: its end's weekday, day, month, hour and minutes, its
 * year too where that isn't this one's, in `timeZone`, the device's unless told.
 */
export function suspendedTexts(
	i18n: Pick<I18n, 't' | 'locale'>,
	ban: Ban,
	now: number,
	timeZone?: string,
): SuspendedTexts {
	const zone = timeZone === undefined ? {} : { timeZone };
	const yearOf = (at: number): string =>
		new Intl.DateTimeFormat('en', { year: 'numeric', ...zone }).format(at);
	const until =
		ban.until === null
			? i18n.t('suspended.forever')
			: i18n.t('suspended.until', {
					when: new Intl.DateTimeFormat(localeTag(i18n.locale), {
						weekday: 'long',
						day: 'numeric',
						month: 'long',
						...(yearOf(ban.until) === yearOf(now) ? {} : { year: 'numeric' }),
						hour: 'numeric',
						minute: '2-digit',
						...zone,
					}).format(ban.until),
				});
	// Split with a group, the words and the address alternate, the words first and last.
	const appeal = i18n
		.t('suspended.appeal', { email: ADDRESS })
		.split(/(\{email\})/)
		.map((piece): AppealPart => (piece === ADDRESS ? { address: APPEAL_ADDRESS } : { text: piece }))
		.filter((part) => !('text' in part) || part.text !== '');
	return { until, why: i18n.t(WHY[ban.reason]), appeal };
}
