// The quality governor: from the frames the plaza draws at full rate, it steps down the quality
// ladder when the plaza can't hold 30 fps, back up only after a long spell of headroom, and never
// back and forth. It only counts frames: what each rung draws is the ladder's business.
import type { Range } from './ladder';

/** The frame rate the plaza holds at least, the floor of architecture.md § 6. */
export const FLOOR_FPS = 30;
/**
 * Under this, over a window, the plaza can't hold the floor. A screen that runs at 30 Hz, such as
 * Discord's on an iPhone or a phone saving power, drops a frame now and then and still holds it.
 */
export const SLOW_FPS = FLOOR_FPS * 0.9;
/** At this or more, over a window, the plaza has room for a sharper rung. */
export const HEADROOM_FPS = FLOOR_FPS * 1.5;
/** How long each judgment watches the frames, in milliseconds. */
export const WINDOW_MS = 2000;
/** How long the frames are ignored after a change, which may stall a frame or two itself. */
export const SETTLE_MS = 2000;
/** How long the headroom must last, window after window, before a step up. */
export const CLIMB_MS = 15_000;
/** The longest an interval between frames counts: a stall weighs as one slow frame, not seconds. */
export const LONGEST_INTERVAL = 500;

/**
 * What a frame leads to: nothing, a step to another rung, or the news that even the ladder's last
 * rung can't hold the floor.
 */
export type Verdict = 'hold' | 'step' | 'tooSlow';

export interface GovernorOptions {
	/** How many rungs the ladder has. The last one is the lowest quality there is. */
	readonly rungs: number;
	/** The rung it starts on, within `range`. */
	readonly start: number;
	readonly range: Range;
	/** Whether it may still report that the last rung is too slow. It does so once at most. */
	readonly mayGiveUp: boolean;
}

export interface Governor {
	/** The rung drawn now, as an index into the ladder: 0 is the best. */
	readonly rung: number;
	/** Whether it may still report that the last rung is too slow. */
	readonly mayGiveUp: boolean;
	/** Told of each frame drawn at full rate, at `now` in milliseconds: what it leads to. */
	frame(now: number): Verdict;
	/** Ignores the frames for a while from the next one: after a pause, a resize or a view change. */
	settle(): void;
	/** Keeps to `range` from now on, moving at once to its nearest rung when outside it. */
	limit(range: Range): void;
	/** Moves to `rung`, within the range, as a player's pick does: no step the frames asked for. */
	jump(rung: number): void;
}

export function createGovernor(options: GovernorOptions): Governor {
	const { rungs } = options;
	let { range, mayGiveUp } = options;
	let rung = options.start;
	// Rungs it stepped back up to, and those of them it later had to leave: it never climbs to one
	// of those again, so it can't go back and forth between two rungs.
	const climbed = new Set<number>();
	const locked = new Set<number>();
	// The previous frame's time, and when the frames start counting, once a first frame has come.
	let last: number | undefined;
	let counting = 0;
	// The window being watched, and how long the headroom has lasted.
	let elapsed = 0;
	let frames = 0;
	let headroom = 0;

	const settle = (): void => {
		last = undefined;
		elapsed = 0;
		frames = 0;
		headroom = 0;
	};
	const moveTo = (next: number): void => {
		if (next === rung) return;
		rung = next;
		settle();
	};

	/** What a window drawn at `fps`, `span` milliseconds long, leads to. */
	const judge = (fps: number, span: number): Verdict => {
		if (fps < SLOW_FPS) {
			headroom = 0;
			if (rung < range.bottom) {
				if (climbed.has(rung)) locked.add(rung);
				moveTo(rung + 1);
				return 'step';
			}
			if (rung === rungs - 1 && mayGiveUp) {
				mayGiveUp = false;
				return 'tooSlow';
			}
			return 'hold';
		}
		if (fps < HEADROOM_FPS) {
			headroom = 0;
			return 'hold';
		}
		headroom += span;
		const up = rung - 1;
		if (headroom < CLIMB_MS || up < range.top || locked.has(up)) return 'hold';
		climbed.add(up);
		moveTo(up);
		return 'step';
	};

	return {
		get rung() {
			return rung;
		},
		get mayGiveUp() {
			return mayGiveUp;
		},
		frame(now) {
			if (last === undefined) {
				last = now;
				counting = now + SETTLE_MS;
				return 'hold';
			}
			const interval = Math.min(LONGEST_INTERVAL, Math.max(0, now - last));
			last = now;
			if (now < counting) return 'hold';
			elapsed += interval;
			frames++;
			if (elapsed < WINDOW_MS) return 'hold';
			const verdict = judge((frames * 1000) / elapsed, elapsed);
			elapsed = 0;
			frames = 0;
			return verdict;
		},
		settle,
		limit(next) {
			range = next;
			moveTo(Math.min(Math.max(rung, range.top), range.bottom));
		},
		jump(next) {
			moveTo(Math.min(Math.max(next, range.top), range.bottom));
		},
	};
}
