import { describe, expect, it } from 'vitest';
import { PLAYER_START } from './avatars/avatars';
import { createCrowd, type Member } from './avatars/crowd';
import { PLAYER } from './avatars/design';
import { createDirector, type View } from './camera/director';
import { createPlazaGrid, groundHeight } from './nav/walkable';
import { createRandom } from './random';
import { TABLES, tableOf } from './tables';
import { createTableVisit } from './tableVisit';

const DT = 1 / 30;
const GAIT = { speed: 2.6, cadence: 13 };

const plazaView: View = () => ({
	az: 90,
	el: 30,
	dist: 15,
	fov: 44,
	target: { x: 0, y: 0, z: 0 },
	shift: [0, 0],
});

function visitOf(members: readonly Member[]) {
	const crowd = createCrowd({
		members,
		grid: createPlazaGrid(),
		ground: groundHeight,
		random: createRandom(1),
		wander: false,
	});
	const director = createDirector(plazaView);
	const visit = createTableVisit(crowd, director, TABLES, plazaView);
	let time = 0;
	const run = (seconds: number): void => {
		for (let t = 0; t < seconds; t += DT) {
			time += DT;
			crowd.step(DT, time);
			director.step(DT);
		}
	};
	return { crowd, director, visit, run, player: crowd.avatars[0] };
}

const playerAt = (x: number, z: number): Member => ({
	design: PLAYER,
	x,
	z,
	facing: 0,
	wanders: false,
	gait: GAIT,
});

describe('createTableVisit', () => {
	it('sits the player at the best framed free seat, and frames the table', () => {
		const { director, visit, run, player } = visitOf([playerAt(PLAYER_START.x, PLAYER_START.z)]);
		visit.sitAt('impostor');
		expect(visit.table).toBe('impostor');
		expect(director.view).not.toBe(plazaView);
		run(10);
		expect(player?.seat).toBe(tableOf('impostor').seats[0]);
		expect(player?.sit.value).toBeCloseTo(1, 2);
		expect(director.settled).toBe(true);
	});

	it('stands the player up where they sit, and frames the plaza again', () => {
		const { director, visit, run, player } = visitOf([playerAt(PLAYER_START.x, PLAYER_START.z)]);
		visit.sitAt('twentyOne');
		run(10);
		const seat = player?.seat;
		visit.standUp();
		expect(visit.table).toBeNull();
		expect(director.view).toBe(plazaView);
		run(3);
		expect(player?.sit.value).toBeCloseTo(0, 2);
		expect(player?.x).toBeCloseTo(seat?.x ?? NaN, 1);
		expect(player?.z).toBeCloseTo(seat?.z ?? NaN, 1);
	});

	it('stops the player where they are when they stand up on the way', () => {
		const { visit, run, player } = visitOf([playerAt(PLAYER_START.x, PLAYER_START.z)]);
		visit.sitAt('trivia');
		run(0.5);
		visit.standUp();
		const x = player?.x ?? NaN;
		const z = player?.z ?? NaN;
		run(2);
		expect(player?.seat).toBeNull();
		expect(Math.hypot((player?.x ?? 0) - x, (player?.z ?? 0) - z)).toBeLessThan(0.2);
	});

	it('passes over a seat someone else has taken', () => {
		const [best, next] = tableOf('impostor').seats;
		const { crowd, visit, run, player } = visitOf([
			playerAt(PLAYER_START.x, PLAYER_START.z),
			playerAt(-4, 0),
		]);
		if (best) crowd.sit(1, best);
		run(5);
		visit.sitAt('impostor');
		run(10);
		expect(player?.seat).toBe(next);
	});

	it('does nothing to stand up from when the player sits nowhere', () => {
		const { director, visit } = visitOf([playerAt(PLAYER_START.x, PLAYER_START.z)]);
		visit.standUp();
		expect(director.view).toBe(plazaView);
		expect(director.settled).toBe(true);
	});
});
