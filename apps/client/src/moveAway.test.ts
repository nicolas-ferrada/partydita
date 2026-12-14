import type { RoomRef } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { moveAway } from './moveAway';

const MINE: RoomRef = { roomId: 'b7c1'.repeat(16), code: 'HOME' };

describe('moveAway', () => {
	it('stands the player up from the table, then moves them, the way they go said', () => {
		const order: string[] = [];
		moveAway(
			{ move: (room, way) => void order.push(`move ${room.code} ${way}`) },
			{ back: () => void order.push('back') },
			MINE,
			'mine',
		);
		expect(order).toEqual(['back', 'move HOME mine']);
	});
});
