// The plaza's ball as the soak kicks it: the faked room passes on a kick of the other person's, the
// same each time, and the ball rolls from it until it rests. The player stays where they stand, so
// that nothing of the plaza comes into sight for the first time during the soak, which three.js
// would put on the graphics card then, counting as what it holds growing; the player's own kicks
// walk them about, and are left to the unit tests and to a check by hand. And as the frames are
// measured with it: kicked again and again through the crowd, making dizzy whoever it rolls into.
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

/**
 * Where the kicks through the crowd start, in turn: on the open paving the room's bots and the
 * walkers stroll, each kick at full power and turned from the one before.
 */
const ABOUT: readonly (readonly [number, number])[] = [
	[-0.6, 4.7],
	[2.6, 4],
	[-4, 6],
	[3, 0.5],
];
const ABOUT_TURN = 67;
/** How often the room passes one on, in milliseconds. */
const ABOUT_MS = 1_000;
/** How often the canvas is asked whether someone is dizzy, in milliseconds. */
const ASK_MS = 200;

/**
 * Has the room pass on the other person's kicks for `ms`, a second apart, through the room's bots and
 * the walkers strolling the plaza, and says how many times someone got dizzy from one, as the canvas
 * says the stunts playing: at least, since two at once count as one.
 */
export async function kickThroughTheCrowd({ page, room }: Session, ms: number): Promise<number> {
	const canvas = page.locator('[data-plaza] canvas');
	const end = Date.now() + ms;
	let next = Date.now();
	let kicks = 0;
	let dizzy = 0;
	let was = false;
	while (Date.now() < end) {
		if (Date.now() >= next) {
			const from = ABOUT[kicks % ABOUT.length] ?? ABOUT[0];
			if (from) room.kick(from, (kicks * ABOUT_TURN) % 360, 1);
			kicks++;
			next += ABOUT_MS;
		}
		const now = (await canvas.getAttribute('data-stunts'))?.includes('dizzy') ?? false;
		if (now && !was) dizzy++;
		was = now;
		await page.waitForTimeout(ASK_MS);
	}
	return dizzy;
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
