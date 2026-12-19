import type { ActionOutcome } from '@partydita/game-kit';
import { describe, expect, it } from 'vitest';
import { createBlobs } from './blobs';
import { toWire } from './wire';

const DRAWING = [{ ink: 0, thickness: 1, eraser: false, points: [5, 5, 50, 50], ms: 200 }];
const blob = (id: string): ActionOutcome => ({
	ok: true,
	answer: { t: 'blob', cid: 'c1', id, value: toWire(DRAWING) },
});

describe('the drawings the room keeps', () => {
	it('asks for each one once', async () => {
		const asked: string[] = [];
		const blobs = createBlobs((id) => {
			asked.push(id);
			return Promise.resolve(blob(id));
		});
		expect(await blobs.get('0:1')).toEqual(DRAWING);
		expect(await blobs.get('0:1')).toEqual(DRAWING);
		expect(asked).toEqual(['0:1']);
	});

	it('asks again for one the room didn’t give', async () => {
		const answers: ActionOutcome[] = [
			{ ok: false, why: 'refused', code: 'not_allowed' },
			blob('2:3'),
		];
		const blobs = createBlobs(() => Promise.resolve(answers.shift() as ActionOutcome));
		expect(await blobs.get('2:3')).toBeUndefined();
		expect(await blobs.get('2:3')).toEqual(DRAWING);
	});
});
