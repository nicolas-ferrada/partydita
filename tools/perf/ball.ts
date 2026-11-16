// The plaza's ball as the soak kicks it: the faked room passes on a kick of the other person's, the
// same each time, and the ball rolls from it until it rests. The player stays where they stand, so
// that nothing of the plaza comes into sight for the first time during the soak, which three.js
// would put on the graphics card then, counting as what it holds growing; the player's own kicks
// walk them about, and are left to the unit tests and to a check by hand.
import { readBall } from './probe.ts';
import { TIMEOUT_MS, type Session } from './session.ts';

/** The kick the room passes on: from behind the table, beyond its seats, along them. */
const KICK = { ball: [-1.4, -4] as const, dir: 0, power: 0.6 };
/** How far the ball goes before a kick counts, in metres. */
const KICKED = 0.2;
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

/** Has the room pass on the other person's kick, and waits until the ball rolls from it and rests. */
export async function kickTheBall({ page, room }: Session): Promise<void> {
	const [x, z] = KICK.ball;
	room.kick(KICK.ball, KICK.dir, KICK.power);
	await until(async () => apart(await page.evaluate(readBall), { x, z }) > KICKED, 'the kick');
	await until(async () => {
		const before = await page.evaluate(readBall);
		await page.waitForTimeout(STILL_MS);
		return apart(await page.evaluate(readBall), before) === 0;
	}, 'the ball to rest');
}
