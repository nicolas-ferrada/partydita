// The ceremony's one end-of-round moment: at the MVP's reveal, the night's peak, the camera moves in
// on its first winner at the table, and the words are the award's own, its title over its winners
// and its line, "Ana · 52 points all night". None when no winner is at the table, as the audience's
// seat or one who left, and none for any other award: ten moments would cover each award's reveal.
// It comes only with news this screen saw (`news.ts`): never on a screen that comes in after the
// reveal, nor again as the room opens again.
import { namesList, type GameTranslate, type Moment, type MomentWords } from '@partydita/game-kit';
import type { Award } from '@partydita/protocol';
import { lookOf } from './look';
import { MVP, type News } from './news';
import type { en } from './texts/en';

/** The MVP's moment: whom the camera moves in on, and the award. */
export interface MvpMoment extends Moment {
	readonly award: Award;
}

/** The ceremony's one moment, which only ever plays once. */
const ROUND = 1;

/**
 * The moment that `news` brings: the MVP's reveal, on its first winner of those `atTable` says sit
 * at the table, or none.
 */
export function mvpMomentIn(
	{ revealed }: News,
	atTable: (id: string) => boolean,
): MvpMoment | null {
	if (revealed?.id !== MVP) return null;
	const focus = revealed.winners.find(atTable);
	return focus === undefined ? null : { round: ROUND, focus, award: revealed };
}

/** What `moment` says: the award's title, over its winners, named as `nameOf` names them, and its line. */
export function momentWords(
	t: GameTranslate<typeof en>,
	nameOf: (id: string) => string,
	{ award }: MvpMoment,
): MomentWords {
	const { title, line } = lookOf(t, award);
	const names = namesList(award.winners.map(nameOf), t('and'));
	return { title, detail: t('momentDetail', { names, line }) };
}
