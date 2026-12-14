import { describe, expect, it } from 'vitest';
import { centimetres } from '@partydita/protocol';
import { createCrowd } from './avatars/crowd';
import { PLAYER } from './avatars/design';
import { PLAYER_GAIT } from './avatars/gait';
import { stopWhenHidden } from './hidden';
import { createPlazaGrid, groundHeight } from './nav/walkable';
import { createRandom } from './random';
import { TABLES } from './tables';
import { headingOfFacing, type Walk } from './walk';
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
	let time = 0;
	/** Draws `seconds` of frames. */
	const run = (seconds: number): void => {
		for (let t = 0; t < seconds - 1e-9; t += DT) {
			time += DT;
			crowd.step(DT, time);
			report.update(DT);
		}
	};
	crowd.steer(0, 0, 1);
	run(1);
	const hide = (): void => {
		page.visibilityState = 'hidden';
		page.dispatchEvent(new Event('visibilitychange'));
	};
	const player = crowd.avatars[0];
	if (!player) throw new Error('no player');
	return { crowd, told, page, window, stop, run, hide, player };
}

describe('stopWhenHidden', () => {
	it('stops the player where they are as the page hides, and tells it at once', () => {
		const { told, hide, player } = setUp();
		const steered = told.length;
		const at = { x: player.x, z: player.z };
		hide();
		expect(player.steer).toBeNull();
		expect(told).toHaveLength(steered + 1);
		// Facing the way they were steered, along +z.
		expect(told.at(-1)).toEqual({
			kind: 'standing',
			at: { x: 4, z: centimetres(at.z) },
			facing: headingOfFacing(0),
		});
	});

	it('tells where a player let go stopped, as the page hides mid-slide, not where it was foreseen', () => {
		const { crowd, told, run, hide, player } = setUp();
		crowd.steer(0, 0, 0);
		run(DT);
		// The stop goes out as they're let go, with where they're foreseen to rest.
		const stopped = told.length;
		const foreseen = told.at(-1);
		expect(foreseen?.kind).toBe('standing');
		run(4 * DT);
		expect(player.steer).not.toBeNull();
		const at = { x: centimetres(player.x), z: centimetres(player.z) };
		expect(foreseen?.at).not.toEqual(at);
		hide();
		expect(told).toHaveLength(stopped + 1);
		expect(told.at(-1)).toEqual({ kind: 'standing', at, facing: headingOfFacing(0) });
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
