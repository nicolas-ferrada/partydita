// The ceremony's end-of-round moments, at the reveals of the night's own two awards: the consolation
// prize's, where the last of the night is left dizzy, stars circling their head, and the MVP's, the
// night's peak. The camera moves in on the award's first winner at the table, and the words are the
// award's own, its title over its winners and its line, "Ana · 52 points all night". None when no
// winner is at the table, as the audience's seat or one who left, and none for any other award: ten
// moments would cover each award's reveal. They come only with news this screen saw (`news.ts`):
// never on a screen that comes in after the reveal, nor again as the room opens again.
import {
	namesList,
	type GameTranslate,
	type Moment,
	type MomentWords,
	type StuntName,
} from '@partydita/game-kit';
import type { Award, AwardId } from '@partydita/protocol';
import { lookOf } from './look';
import { MVP, type News } from './news';
import type { en } from './texts/en';

/** An award's moment: whom the camera moves in on, the award, and what plays on them. */
export interface AwardMoment extends Moment {
	readonly award: Award;
}

/**
 * The awards whose reveal brings a moment, in ceremony order, where the MVP's is always last, each one
 * its round, and the stunt its focus plays, if any: the consolation prize's last of the night is left
 * dizzy for the moment's time.
 */
const MOMENTS: readonly {
	readonly id: AwardId;
	readonly stunt: Exclude<StuntName, 'launched'> | null;
}[] = [
	{ id: 'lantern', stunt: 'dizzy' },
	{ id: MVP, stunt: null },
];

/**
 * The moment that `news` brings: the consolation prize's or the MVP's reveal, on its first winner of
 * those `atTable` says sit at the table, or none.
 */
export function awardMomentIn(
	{ revealed }: News,
	atTable: (id: string) => boolean,
): AwardMoment | null {
	const moment = MOMENTS.find(({ id }) => id === revealed?.id);
	const focus = revealed?.winners.find(atTable);
	if (!revealed || !moment || focus === undefined) return null;
	const { stunt } = moment;
	return {
		round: MOMENTS.indexOf(moment) + 1,
		focus,
		award: revealed,
		...(stunt ? { stunts: [{ stunt, ids: [focus] }] } : {}),
	};
}

/** What `moment` says: the award's title, over its winners, named as `nameOf` names them, and its line. */
export function momentWords(
	t: GameTranslate<typeof en>,
	nameOf: (id: string) => string,
	{ award }: AwardMoment,
): MomentWords {
	const { title, line } = lookOf(t, award);
	const names = namesList(award.winners.map(nameOf), t('and'));
	return { title, detail: t('momentDetail', { names, line }) };
}
