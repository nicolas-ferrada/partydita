// The night's standing, as everyone in the room sees it between games, from the room's view: who
// leads the night's points, those who left and the audience's seat included, by how much over the
// next, and how far the night's final is, or that it's the next game, or this one. Who leads and
// every point are the server's: only the gap to the next is counted here, from the same points.
// Nothing shows before anyone scored, unless the final is next, nor from a room that sends no
// night's points.
import type { RoomSnapshot } from '@partydita/core';
import type { I18n } from '@partydita/ui';
import { namesList } from '@partydita/game-kit/names';
import { sayWho, whoOf, type Who } from './lastResult';

/** Where the night's final stands. */
export type FinalNote =
	/** This many games, or Zapping rounds, are still to play before it. */
	| { readonly kind: 'in'; readonly games: number }
	/** It's the next game, from a game that isn't it. */
	| { readonly kind: 'next' }
	/** In the lobby, the next game started is the final; while a game runs, this one is. */
	| { readonly kind: 'now' };

export interface NightStanding {
	/** Who leads, ties sharing, in the view's order: none where the final comes before any point. */
	readonly leaders: readonly Who[];
	/** The leaders' points. */
	readonly points: number;
	/** How far a lone leader is ahead of the next, or null for a tie at the top. */
	readonly ahead: number | null;
	/** Where the final stands, or nothing where the room doesn't say. */
	readonly final: FinalNote | undefined;
}

/** The night's standing in `room`, or nothing to show. */
export function nightStandingOf(room: RoomSnapshot | undefined): NightStanding | undefined {
	if (!room) return undefined;
	const { points, leaders, finalIn, final, names } = room.view.session;
	if (points === undefined || leaders === undefined) return undefined;
	const note = finalOf(finalIn, final);
	const lead = leaders.flatMap((id) => (owns(points, id) ? [id] : []));
	const top = lead[0] === undefined ? undefined : points[lead[0]];
	if (top === undefined || top <= 0) {
		return note?.kind === 'now' ? { leaders: [], points: 0, ahead: null, final: note } : undefined;
	}
	const rest = Object.entries(points).filter(([id]) => !lead.includes(id));
	const next = Math.max(0, ...rest.map(([, total]) => total));
	return {
		leaders: lead.map((id) => whoOf(room, names, id)),
		points: top,
		ahead: lead.length === 1 ? top - next : null,
		final: note,
	};
}

function finalOf(finalIn: number | undefined, final: boolean | undefined): FinalNote | undefined {
	if (final === true) return { kind: 'now' };
	if (finalIn === undefined) return undefined;
	return finalIn > 0 ? { kind: 'in', games: finalIn } : { kind: 'next' };
}

/** Whether `points` holds `id` as its own key. */
function owns(points: Readonly<Record<string, number>>, id: string): boolean {
	return Object.prototype.hasOwnProperty.call(points, id);
}

/** The standing in words: who leads and by how much, and where the final stands. */
export interface NightWords {
	/** Who leads, or empty where nobody does yet. */
	readonly lead: string;
	/** How far the final is, or that it's next, or empty where it's on or the room doesn't say. */
	readonly final: string;
}

/** The standing in the language on screen. */
export function sayStanding(i18n: Pick<I18n, 't'>, standing: NightStanding): NightWords {
	return { lead: sayLead(i18n, standing), final: sayFinal(i18n, standing.final) };
}

function sayLead(i18n: Pick<I18n, 't'>, { leaders, points, ahead }: NightStanding): string {
	const [one] = leaders;
	if (one === undefined) return '';
	if (ahead === null || leaders.length > 1) {
		const names = namesList(
			leaders.map((who) => sayWho(i18n, who)),
			i18n.t('room.lastAnd'),
		);
		return i18n.t('night.tied', { names, points });
	}
	if ('name' in one && one.you) {
		return ahead === 1 ? i18n.t('night.leadYouOne') : i18n.t('night.leadYou', { points: ahead });
	}
	const name = sayWho(i18n, one);
	return ahead === 1
		? i18n.t('night.leadsOne', { name })
		: i18n.t('night.leads', { name, points: ahead });
}

function sayFinal(i18n: Pick<I18n, 't'>, final: FinalNote | undefined): string {
	switch (final?.kind) {
		case 'in':
			return final.games === 1
				? i18n.t('night.finalInOne')
				: i18n.t('night.finalIn', { count: final.games });
		case 'next':
			return i18n.t('night.finalNext');
		default:
			return '';
	}
}
