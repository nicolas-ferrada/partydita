import { AUDIENCE_SEAT, ProtocolError } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import type { GameCrowd, GameSeat, GameSnapshot } from './context';
import {
	chipTotalOf,
	hostSeated,
	leadSeated,
	orNull,
	privateViewOf,
	screenRoomOf,
	watchingOf,
} from './reading';

const seat = (id: string, name: string): GameSeat => ({
	id,
	name,
	avatar: null,
	character: { body: 'pink', accessory: 'none', accent: 'pink' },
	bot: false,
	away: false,
});

const ANA = seat('p-ana', 'Ana');
const BETO = seat('p-beto', 'Beto');

const snapshotOf = (extra: Partial<GameSnapshot> = {}): GameSnapshot => ({
	phase: 'turn',
	deadline: 12_000,
	step: 7,
	view: {},
	private: null,
	seats: [ANA, BETO],
	you: BETO.id,
	host: ANA.id,
	watching: false,
	started: false,
	live: true,
	...extra,
});

describe('orNull', () => {
	it('gives what it read', () => {
		expect(orNull(() => 42)).toBe(42);
	});

	it('reads what’s off the API’s shape as nothing to draw', () => {
		expect(
			orNull(() => {
				throw new ProtocolError('view.round', 'a number');
			}),
		).toBeNull();
	});

	it('lets any other failure through, as a mistake here', () => {
		expect(() =>
			orNull(() => {
				throw new TypeError('a bug');
			}),
		).toThrow(TypeError);
	});
});

describe('screenRoomOf', () => {
	it('says who the player is, the room’s step and the phase’s deadline', () => {
		expect(screenRoomOf(snapshotOf())).toMatchObject({
			you: BETO.id,
			step: 7,
			deadline: 12_000,
		});
		expect(screenRoomOf(snapshotOf({ deadline: null })).deadline).toBeNull();
	});

	it('says who hosts, and whether the room is live', () => {
		expect(screenRoomOf(snapshotOf()).hosting).toBe(false);
		expect(screenRoomOf(snapshotOf({ host: BETO.id })).hosting).toBe(true);
		expect(screenRoomOf(snapshotOf({ host: null })).hosting).toBe(false);
		expect(screenRoomOf(snapshotOf()).live).toBe(true);
		expect(screenRoomOf(snapshotOf({ live: false })).live).toBe(false);
	});

	it('says whether the player is in the audience, playing as its seat: not where the snapshot leaves it out', () => {
		expect(screenRoomOf(snapshotOf()).inAudience).toBe(false);
		expect(screenRoomOf(snapshotOf({ inAudience: false })).inAudience).toBe(false);
		const audience = screenRoomOf(snapshotOf({ inAudience: true, you: AUDIENCE_SEAT }));
		expect(audience).toMatchObject({ inAudience: true, you: AUDIENCE_SEAT, hosting: false });
	});

	it('says whether the player’s streamer mode is on: not where the snapshot leaves it out', () => {
		expect(screenRoomOf(snapshotOf()).streamerMode).toBe(false);
		expect(screenRoomOf(snapshotOf({ streamerMode: false })).streamerMode).toBe(false);
		// The streamer plays on their own screen, so they still host there.
		const streaming = screenRoomOf(snapshotOf({ streamerMode: true, host: BETO.id }));
		expect(streaming).toMatchObject({ streamerMode: true, hosting: true });
	});

	it('gives the room’s audience as everyone sees it, or none where the snapshot leaves it out', () => {
		expect(screenRoomOf(snapshotOf()).crowd).toBeNull();
		const crowd: GameCrowd = {
			count: 3,
			top: [{ id: 'p-zoe', name: 'Zoe', points: 120 }],
			last: { game: 'quiz', key: '4', counts: [1, 2, 0, 0], value: 1 },
		};
		expect(screenRoomOf(snapshotOf({ crowd })).crowd).toBe(crowd);
	});

	it('says whether the player leads the room’s flow, as the app says, the host where it doesn’t', () => {
		// In a public room, which has no host, anyone seated in it leads.
		const open = screenRoomOf(snapshotOf({ host: null, mayLead: true }));
		expect(open).toMatchObject({ hosting: false, leading: true });
		expect(screenRoomOf(snapshotOf({ host: null, mayLead: false })).leading).toBe(false);
		// The app says it always; a snapshot that leaves it out is a room of friends', led by its host.
		expect(screenRoomOf(snapshotOf({ host: BETO.id })).leading).toBe(true);
		expect(screenRoomOf(snapshotOf()).leading).toBe(false);
	});

	it('knows each seat by its id', () => {
		const { seats } = screenRoomOf(snapshotOf());
		expect(seats.get(ANA.id)?.name).toBe('Ana');
		expect(seats.get('p-gone')).toBeUndefined();
	});

	it('says whether the game plays as a round of a match: not where the snapshot leaves it out', () => {
		expect(screenRoomOf(snapshotOf()).asRound).toBe(false);
		expect(screenRoomOf(snapshotOf({ asRound: false })).asRound).toBe(false);
		expect(screenRoomOf(snapshotOf({ asRound: true })).asRound).toBe(true);
	});
});

describe('privateViewOf', () => {
	const own = { round: 2, role: 'player', word: 'apple' };

	it('gives the player’s private view as it came, in streamer mode too, whose card draws its secrets', () => {
		expect(privateViewOf(snapshotOf({ private: own }))).toBe(own);
		expect(privateViewOf(snapshotOf({ private: own, streamerMode: true }))).toBe(own);
		expect(privateViewOf(snapshotOf())).toBeNull();
	});
});

describe('watchingOf', () => {
	const players = [ANA.id, BETO.id];

	it('takes a player the view seats as playing', () => {
		expect(watchingOf(snapshotOf(), players)).toBe(false);
	});

	it('takes a member the view didn’t seat, or one the room says watches, as watching', () => {
		expect(watchingOf(snapshotOf({ you: 'p-zoe' }), players)).toBe(true);
		expect(watchingOf(snapshotOf({ watching: true }), players)).toBe(true);
	});

	it('takes the audience as watching until the view seats its seat', () => {
		const audience = snapshotOf({ inAudience: true, you: AUDIENCE_SEAT });
		expect(watchingOf(audience, players)).toBe(true);
		expect(watchingOf(audience, [...players, AUDIENCE_SEAT])).toBe(false);
	});

	it('goes by the room alone while there’s no view to read', () => {
		expect(watchingOf(snapshotOf({ you: 'p-zoe' }), undefined)).toBe(false);
		expect(watchingOf(snapshotOf({ watching: true }), undefined)).toBe(true);
	});
});

describe('hostSeated', () => {
	it('gives the game’s host controls to a host who has a seat in it', () => {
		expect(hostSeated({ hosting: true, watching: false })).toBe(true);
	});

	it('gives none to a host who only watches, as one who came in mid-game, nor to anyone else', () => {
		expect(hostSeated({ hosting: true, watching: true })).toBe(false);
		expect(hostSeated({ hosting: false, watching: false })).toBe(false);
		expect(hostSeated({ hosting: false, watching: true })).toBe(false);
	});
});

describe('leadSeated', () => {
	it('gives the game’s controls that move it on to one who leads and has a seat in it', () => {
		expect(leadSeated({ leading: true, watching: false })).toBe(true);
	});

	it('gives none to one who leads but only watches, nor to anyone who doesn’t lead', () => {
		expect(leadSeated({ leading: true, watching: true })).toBe(false);
		expect(leadSeated({ leading: false, watching: false })).toBe(false);
		expect(leadSeated({ leading: false, watching: true })).toBe(false);
	});
});

describe('chipTotalOf', () => {
	it('shows a player’s total, none of it scored yet included', () => {
		const player = { inAudience: false, watching: false };
		expect(chipTotalOf(player, 0)).toBe(0);
		expect(chipTotalOf(player, 12)).toBe(12);
	});

	it('shows none for one who watches, for “Points”', () => {
		expect(chipTotalOf({ inAudience: false, watching: true }, 0)).toBeNull();
		expect(chipTotalOf({ inAudience: false, watching: true }, 12)).toBeNull();
	});

	it('shows the audience’s seat’s total once it has scored, and none before', () => {
		for (const watching of [false, true]) {
			const audience = { inAudience: true, watching };
			expect(chipTotalOf(audience, 0), String(watching)).toBeNull();
			expect(chipTotalOf(audience, 7), String(watching)).toBe(7);
		}
	});
});
