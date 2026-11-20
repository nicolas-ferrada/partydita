import type { RoomSnapshot } from '@partydita/core';
import type { RoomPlayer, RoomView } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { CHIP_FACES, chipCrowd } from './roomChip';

const LUNA = 'p-5b0f3c2e';

function player(id: string, extra: Partial<RoomPlayer> = {}): RoomPlayer {
	return {
		id,
		name: id.toUpperCase(),
		role: 'player',
		platform: 'web',
		avatar: null,
		character: null,
		level: 1,
		...extra,
	};
}

function room(players: readonly RoomPlayer[]): RoomSnapshot {
	const view: RoomView = {
		id: 'room-8c1f2e',
		code: 'QX7P',
		seq: 1,
		step: 0,
		hostId: players[0]?.id ?? null,
		players,
		contentLocale: 'en',
		selectedGame: null,
		game: null,
		lastResult: null,
		session: { played: 0, since: null, awardsFrom: 5 },
		audience: {
			top: [],
			last: null,
			invite: null,
			first: false,
			count: 3,
			hands: [],
			seats: 0,
			hostPicks: false,
		},
	};
	return { you: LUNA, seq: 1, view, private: null, online: [LUNA] };
}

const ids = (count: number) => Array.from({ length: count }, (_, i) => `p-${i}`);

describe('the room’s chip on a computer', () => {
	it('shows everyone’s face in the room’s order while they fit, and counts them', () => {
		const players = [player(LUNA), player('p-sol'), player('@bot:1', { platform: 'bot' })];
		const crowd = chipCrowd(room(players), 'computer');
		expect(crowd.count).toBe(3);
		expect(crowd.faces.map((face) => face.id)).toEqual([LUNA, 'p-sol', '@bot:1']);
	});

	it('shows the first five faces, and counts everyone, the room’s audience left out', () => {
		const everyone = ids(CHIP_FACES + 3);
		const crowd = chipCrowd(room(everyone.map((id) => player(id))), 'computer');
		expect(CHIP_FACES).toBe(5);
		expect(crowd.count).toBe(everyone.length);
		expect(crowd.faces.map((face) => face.id)).toEqual(everyone.slice(0, CHIP_FACES));
	});

	it('shows each face by the member’s own name and avatar', () => {
		const [face] = chipCrowd(
			room([player(LUNA, { name: 'Luna', avatar: 'p:bee' })]),
			'computer',
		).faces;
		expect(face).toMatchObject({ id: LUNA, name: 'Luna', avatar: 'p:bee' });
	});

	it('counts nobody in an empty room', () => {
		expect(chipCrowd(room([]), 'computer')).toEqual({ count: 0, faces: [] });
	});
});

describe('the room’s chip on a phone', () => {
	it('counts everyone, and gives no faces, which a phone doesn’t show', () => {
		const everyone = ids(CHIP_FACES + 3);
		expect(chipCrowd(room(everyone.map((id) => player(id))), 'phone')).toEqual({
			count: everyone.length,
			faces: [],
		});
	});
});
