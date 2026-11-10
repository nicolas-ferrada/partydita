// What "Your profile" says of becoming a founder, while the server still makes them: how far a
// player who isn't one is, "Founder: level 3 of 5", and the beta's notice, for everyone. Once the
// server makes no more, neither shows. The founders' level is the API's, only shown here.
import { FOUNDERS_LEVEL, type MyProfile } from '@partydita/protocol';
import type { I18n } from '@partydita/ui';

type Founders = Pick<MyProfile, 'founder' | 'foundersOpen'> & {
	readonly level: Pick<MyProfile['level'], 'level'>;
};

/**
 * "Founder: level 3 of 5", for a player who isn't a founder while the server still makes them, or
 * nothing. A level past the founders' reads as the founders' level, as the production client caps
 * it, so that it never says "level 7 of 5".
 */
export function founderProgress(i18n: Pick<I18n, 't'>, profile: Founders): string | undefined {
	if (profile.founder || !profile.foundersOpen) return undefined;
	return i18n.t('profile.founderProgress', {
		level: Math.min(profile.level.level, FOUNDERS_LEVEL),
		goal: FOUNDERS_LEVEL,
	});
}

/** The beta's notice, for everyone while the server still makes founders, or nothing. */
export function betaNotice(
	i18n: Pick<I18n, 't'>,
	profile: Pick<MyProfile, 'foundersOpen'>,
): string | undefined {
	return profile.foundersOpen ? i18n.t('profile.beta', { level: FOUNDERS_LEVEL }) : undefined;
}
