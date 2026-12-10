import { translator, type RoomSnapshot } from '@partydita/core';
import { AUDIENCE_SEAT, type RoomPlayer, type RoomSession } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { nightStandingOf, sayStanding } from './nightStanding';

const LUNA = 'p-5b0f3c2e';
const SOL = 'p-c71d2a90';
const PIXEL = '@bot:1';
const CARO = 'p-9e4a7b10';

function player(id: string, name: string): RoomPlayer {
	return { id, name, role: 'player', platform: 'web', avatar: null, character: null, level: 1 };
}

/** The room as Luna's connection keeps it, with the night `session` and the game running, if any. */
function roomWith(
	session: RoomSession,
	{ running = false, you = LUNA }: { running?: boolean; you?: string } = {},
): RoomSnapshot {
	return {
		you,
		seq: 9,
		online: [SOL, LUNA],
		private: null,
		view: {
			id: 'room-8c1f2e',
			code: 'QX7P',
			seq: 9,
			step: 4,
			hostId: SOL,
			players: [player(SOL, 'Sol'), player(LUNA, 'Luna'), player(PIXEL, 'Pixel')],
			contentLocale: 'en',
			selectedGame: null,
			game: running ? { id: 'quiz', phase: 'question', deadline: null, view: {} } : null,
			lastResult: null,
			session,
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
	};
}

/** A night of `played` games with `points`, its leaders and its final as the server sends them. */
function night(
	points: Readonly<Record<string, number>>,
	leaders: readonly string[],
	more: Partial<RoomSession> = {},
): RoomSession {
	return {
		played: 2,
		since: 1_000,
		awardsFrom: 5,
		points,
		leaders,
		finalIn: 3,
		final: false,
		...more,
	};
}

const en = { t: translator('en') };
const es = { t: translator('es') };
const pt = { t: translator('pt') };

describe('nightStandingOf', () => {
	it('says who leads, by the room’s points, and by how much over the next', () => {
		const standing = nightStandingOf(roomWith(night({ [SOL]: 38, [LUNA]: 31, [CARO]: 24 }, [SOL])));
		expect(standing).toEqual({
			leaders: [{ name: 'Sol', you: false }],
			points: 38,
			ahead: 7,
			final: { kind: 'in', games: 3 },
		});
		expect(sayStanding(en, standing!)).toEqual({
			lead: 'Sol leads by 7 points',
			final: '3 games to the final',
		});
		expect(sayStanding(es, standing!)).toEqual({
			lead: 'Sol va ganando por 7 puntos',
			final: 'Faltan 3 partidas para la final',
		});
		expect(sayStanding(pt, standing!)).toEqual({
			lead: 'Sol lidera por 7 pontos',
			final: 'Faltam 3 partidas para a final',
		});
	});

	it('follows the room’s leaders, never its own count', () => {
		// The server's leaders are the truth: here it names Luna, whatever the points say.
		const standing = nightStandingOf(roomWith(night({ [SOL]: 20, [LUNA]: 20 }, [LUNA])));
		expect(standing?.leaders).toEqual([{ name: 'Luna', you: true }]);
		expect(standing?.ahead).toBe(0);
	});

	it('says the player leads, and a lead of one point, in each language', () => {
		const standing = nightStandingOf(roomWith(night({ [LUNA]: 10, [SOL]: 9 }, [LUNA])))!;
		expect(sayStanding(en, standing).lead).toBe('You lead by 1 point');
		expect(sayStanding(es, standing).lead).toBe('Vas ganando por 1 punto');
		expect(sayStanding(pt, standing).lead).toBe('Você lidera por 1 ponto');
		const far = nightStandingOf(roomWith(night({ [LUNA]: 17, [SOL]: 7 }, [LUNA])))!;
		expect(sayStanding(en, far).lead).toBe('You lead by 10 points');
		const one = nightStandingOf(roomWith(night({ [SOL]: 10, [LUNA]: 9 }, [SOL])))!;
		expect(sayStanding(es, one).lead).toBe('Sol va ganando por 1 punto');
	});

	it('shares a tie at the top, with the points they share', () => {
		const standing = nightStandingOf(
			roomWith(night({ [SOL]: 20, [LUNA]: 20, [CARO]: 3 }, [SOL, LUNA])),
		)!;
		expect(standing.leaders).toEqual([
			{ name: 'Sol', you: false },
			{ name: 'Luna', you: true },
		]);
		expect(standing.ahead).toBeNull();
		expect(sayStanding(en, standing).lead).toBe('Sol and Luna (you) are tied at 20');
		expect(sayStanding(es, standing).lead).toBe('Sol y Luna (tú) empatan con 20');
		expect(sayStanding(pt, standing).lead).toBe('Sol e Luna (você) empatam com 20');
	});

	it('names one who left by the night’s names, and the audience’s seat as the audience', () => {
		const gone = nightStandingOf(
			roomWith(night({ [CARO]: 24, [SOL]: 14 }, [CARO], { names: { [CARO]: 'Caro' } })),
		)!;
		expect(gone.leaders).toEqual([{ name: 'Caro', you: false }]);
		expect(sayStanding(en, gone).lead).toBe('Caro leads by 10 points');
		const crowd = nightStandingOf(
			roomWith(night({ [AUDIENCE_SEAT]: 12, [SOL]: 5 }, [AUDIENCE_SEAT])),
		)!;
		expect(sayStanding(en, crowd).lead).toBe('The audience leads by 7 points');
		expect(sayStanding(es, crowd).lead).toBe('El público va ganando por 7 puntos');
		// A name the night didn't keep, as one the stream's filter left out, still says who it was.
		const unnamed = nightStandingOf(roomWith(night({ [CARO]: 24 }, [CARO])))!;
		expect(sayStanding(en, unnamed).lead).toBe('Someone who left leads by 24 points');
	});

	it('says how many games are left to the final, one, that it’s next, and nothing once it’s on', () => {
		const one = nightStandingOf(roomWith(night({ [SOL]: 10 }, [SOL], { finalIn: 1 })))!;
		expect(sayStanding(en, one).final).toBe('1 game to the final');
		expect(sayStanding(es, one).final).toBe('Falta 1 partida para la final');
		expect(sayStanding(pt, one).final).toBe('Falta 1 partida para a final');
		// A Zapping that passed the mark mid-way isn't the final: the next game is.
		const next = nightStandingOf(
			roomWith(night({ [SOL]: 10 }, [SOL], { finalIn: 0, final: false }), { running: true }),
		)!;
		expect(next.final).toEqual({ kind: 'next' });
		expect(sayStanding(en, next).final).toBe('The final is next');
		const now = nightStandingOf(
			roomWith(night({ [SOL]: 10 }, [SOL], { finalIn: 0, final: true })),
		)!;
		expect(now.final).toEqual({ kind: 'now' });
		expect(sayStanding(en, now).final).toBe('');
	});

	it('shows the final’s points doubled as the room counts them, never doubling them itself', () => {
		// After a Zapping final's round, its places came doubled in the room's points.
		const final = nightStandingOf(
			roomWith(night({ [SOL]: 58, [LUNA]: 45 }, [SOL], { finalIn: 0, final: true }), {
				running: true,
			}),
		)!;
		expect(final).toMatchObject({ points: 58, ahead: 13, final: { kind: 'now' } });
	});

	it('hides before anyone scored, unless the final is next', () => {
		expect(nightStandingOf(roomWith(night({}, [])))).toBeUndefined();
		expect(nightStandingOf(roomWith(night({ [SOL]: 0, [LUNA]: 0 }, [])))).toBeUndefined();
		expect(nightStandingOf(roomWith(night({}, [], { finalIn: 0, final: true })))).toEqual({
			leaders: [],
			points: 0,
			ahead: null,
			final: { kind: 'now' },
		});
	});

	it('hides for a room that sends no night’s points, and out of a room', () => {
		expect(nightStandingOf(roomWith({ played: 6, since: 1_000, awardsFrom: 5 }))).toBeUndefined();
		expect(nightStandingOf(undefined)).toBeUndefined();
	});

	it('leaves the final out where the room doesn’t say it', () => {
		const standing = nightStandingOf(
			roomWith({ played: 2, since: 1_000, awardsFrom: 5, points: { [SOL]: 10 }, leaders: [SOL] }),
		)!;
		expect(standing.final).toBeUndefined();
		expect(sayStanding(en, standing)).toEqual({ lead: 'Sol leads by 10 points', final: '' });
	});

	it('takes no leader the points don’t hold', () => {
		expect(nightStandingOf(roomWith(night({ [SOL]: 10 }, ['__proto__'])))).toBeUndefined();
	});
});
