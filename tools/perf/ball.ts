// The plaza's ball as the soak kicks it: put back at one place by the faked room, as another
// member's kick that leaves it there would, then kicked with a click on it, as a player does. The
// place shows from where the player stands up from the table, so that the player walks the same way
// to it each time, and then stands on it: nothing of the plaza comes into sight for the first time
// during the soak, which three.js would put on the graphics card then, counting as what it holds
// growing.
import { ballOnPage, readBall, towardBall } from './probe.ts';
import { PLAZA_HOST, TIMEOUT_MS, type Session } from './session.ts';

/** Where the room puts the ball back before each kick: behind the table, beyond its seats. */
const PUT_BACK: readonly [number, number] = [-1.4, -4];
/** How far the ball goes before a kick counts, in metres. */
const KICKED = 0.2;
/** How long a click toward the ball walks the player before the next, in milliseconds. */
const WALK_MS = 2_000;
/** How many clicks toward the ball, at most, before it shows. */
const WALKS = 12;
/** How long the ball holds still for it to rest, in milliseconds. */
const STILL_MS = 400;

type Place = { readonly x: number; readonly z: number } | null;

/** How far apart two places of the ball are, in metres: none apart when either is missing. */
const apart = (a: Place, b: Place): number => (a && b ? Math.hypot(a.x - b.x, a.z - b.z) : 0);

/** Waits until `check` holds, asking every 50 ms. */
async function until(check: () => Promise<boolean>, what: string): Promise<void> {
	const end = Date.now() + TIMEOUT_MS;
	while (!(await check())) {
		if (Date.now() > end) throw new Error(`Timed out waiting for ${what}`);
		await new Promise((resolve) => setTimeout(resolve, 50));
	}
}

/**
 * Puts the ball back, and kicks it with a click on it: within reach it's kicked at once, and from
 * further the player walks to it and kicks it as they get there; out of sight, they walk its way
 * first, a click on the ground toward it at a time. Then waits until it rests.
 */
export async function kickTheBall({ page, room }: Session): Promise<void> {
	const [x, z] = PUT_BACK;
	room.kick(PUT_BACK);
	await until(async () => {
		const ball = await page.evaluate(readBall);
		return ball !== null && apart(ball, { x, z }) < 0.01;
	}, 'the ball to be put back');
	for (let walks = 0; ; walks++) {
		const point = await page.evaluate(ballOnPage, PLAZA_HOST);
		if (point) {
			const from = await page.evaluate(readBall);
			await page.mouse.click(point.x, point.y);
			await until(async () => apart(await page.evaluate(readBall), from) > KICKED, 'a kick');
			await until(async () => {
				const before = await page.evaluate(readBall);
				await page.waitForTimeout(STILL_MS);
				return apart(await page.evaluate(readBall), before) === 0;
			}, 'the ball to rest');
			return;
		}
		const toward = await page.evaluate(towardBall, PLAZA_HOST);
		if (!toward || walks >= WALKS) throw new Error('The ball never came into sight');
		await page.mouse.click(toward.x, toward.y);
		await page.waitForTimeout(WALK_MS);
	}
}
