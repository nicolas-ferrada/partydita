// The plaza's ball as the soak kicks it: the faked room passes on a kick of the other person's, the
// same each time, and the ball rolls from it until it rests. The player stays where they stand, so
// that nothing of the plaza comes into sight for the first time during the soak, which three.js
// would put on the graphics card then, counting as what it holds growing; the player's own kicks
// walk them about, and are left to the unit tests and to a check by hand. Any kick may make
// someone dizzy, so the soak has the ball make the player dizzy first. And as the frames are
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

/** Whether the canvas says someone is dizzy, among the stunts playing. */
const dizzyNow = async ({ page }: Session): Promise<boolean> =>
	(await page.locator('[data-plaza] canvas').getAttribute('data-stunts'))?.includes('dizzy') ??
	false;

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
 * Has the room pass on the other person's kicks for `ms`, a second apart, through the room's bots
 * and the walkers strolling the plaza, and says how many times someone got dizzy from one, as the
 * canvas says the stunts playing: at least, since two at once count as one.
 */
export async function kickThroughTheCrowd(session: Session, ms: number): Promise<number> {
	const { page, room } = session;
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
		const now = await dizzyNow(session);
		if (now && !was) dizzy++;
		was = now;
		await page.waitForTimeout(ASK_MS);
	}
	return dizzy;
}

/** Where the player comes in, and stands as a session opens: the plaza's `PLAYER_START`. */
const ENTRANCE = { x: -1.4, z: 3.2 };
/** The kick at them: from 2.2 m before them, on the camera's side, straight at them. */
const AT_THEM = { ball: [ENTRANCE.x, ENTRANCE.z + 2.2] as const, dir: 270, power: 0.55 };
/** How long a kick at them has to make someone dizzy, in milliseconds, before it's kicked again. */
const BONK_MS = 2_000;

/**
 * Has the room kick the ball at the player where they stand as the session opens, again until
 * someone is dizzy from it, as once the ball's and the stunts' pieces have come, and waits until
 * nobody is: so that the stars round a dizzy head have been drawn once before the soak, where any
 * kick may make someone dizzy, as everything else it shows has been.
 */
export async function bonkThePlayer(session: Session): Promise<void> {
	const end = Date.now() + TIMEOUT_MS;
	while (!(await dizzyNow(session))) {
		if (Date.now() > end) throw new Error('Timed out waiting for the ball to make someone dizzy');
		session.room.kick(AT_THEM.ball, AT_THEM.dir, AT_THEM.power);
		const kicked = Date.now();
		while (Date.now() - kicked < BONK_MS && !(await dizzyNow(session))) {
			await session.page.waitForTimeout(ASK_MS);
		}
	}
	await until(async () => !(await dizzyNow(session)), 'nobody to be dizzy');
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
