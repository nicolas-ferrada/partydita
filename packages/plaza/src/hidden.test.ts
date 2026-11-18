import { describe, expect, it } from 'vitest';
import { centimetres } from '@partydita/protocol';
import { createCrowd } from './avatars/crowd';
import { PLAYER } from './avatars/design';
import { PLAYER_GAIT } from './avatars/gait';
import { stopWhenHidden } from './hidden';
import { createPlazaGrid, groundHeight } from './nav/walkable';
import { createRandom } from './random';
import { TABLES } from './tables';
import type { Walk } from './walk';
import { createWalkReport } from './walkReport';

const DT = 1 / 60;

/** The player steered across open ground, their walks told, on a page that hides when told. */
function setUp(walks = true) {
	const crowd = createCrowd({
		members: [{ design: PLAYER, x: 4, z: -2, facing: 0, wanders: false, gait: PLAYER_GAIT }],
		grid: createPlazaGrid(),
		ground: groundHeight,
		random: createRandom(1),
		wander: false,
	});
	const told: Walk[] = [];
	const report = createWalkReport(crowd, 0, TABLES, (walk) => told.push(walk));
	const page = Object.assign(new EventTarget(), {
		visibilityState: 'visible' as DocumentVisibilityState,
	});
	const window = new EventTarget();
	const stop = stopWhenHidden({ page, window, crowd, player: 0, report, walks: () => walks });
	crowd.steer(0, 0, 1);
	for (let time = DT; time < 1; time += DT) {
		crowd.step(DT, time);
		report.update(DT);
	}
	const hide = (): void => {
		page.visibilityState = 'hidden';
		page.dispatchEvent(new Event('visibilitychange'));
	};
	const player = crowd.avatars[0];
	if (!player) throw new Error('no player');
	return { crowd, told, page, window, stop, hide, player };
}

describe('stopWhenHidden', () => {
	it('stops the player where they are as the page hides, and tells it at once', () => {
		const { told, hide, player } = setUp();
		const steered = told.length;
		const at = { x: player.x, z: player.z };
		hide();
		expect(player.steer).toBeNull();
		expect(told).toHaveLength(steered + 1);
		expect(told.at(-1)).toEqual({ kind: 'standing', at: { x: 4, z: centimetres(at.z) } });
	});

	it('does the same as the page is left', () => {
		const { told, window, player } = setUp();
		const steered = told.length;
		window.dispatchEvent(new Event('pagehide'));
		expect(player.steer).toBeNull();
		expect(told).toHaveLength(steered + 1);
		expect(told.at(-1)?.kind).toBe('standing');
	});

	it('leaves a player at a table on their way, and tells only what changed', () => {
		const { told, hide, player } = setUp(false);
		const steered = told.length;
		hide();
		expect(player.steer).not.toBeNull();
		expect(told).toHaveLength(steered);
	});

	it('does nothing once stopped, nor as the page shows again', () => {
		const { told, page, stop, hide, player } = setUp();
		const steered = told.length;
		page.visibilityState = 'visible';
		page.dispatchEvent(new Event('visibilitychange'));
		expect(told).toHaveLength(steered);
		stop();
		hide();
		expect(player.steer).not.toBeNull();
		expect(told).toHaveLength(steered);
	});
});
