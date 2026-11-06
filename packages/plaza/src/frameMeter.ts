// Counts the frames the plaza draws: in all, and in the last second.

const WINDOW_MS = 1000;

export interface FrameMeter {
	/** Records a frame drawn at `now`, in milliseconds. */
	record(now: number): void;
	/** Frames drawn since the meter was created. */
	readonly drawn: number;
	/** Frames drawn in the second before `now`. */
	perSecond(now: number): number;
}

export function createFrameMeter(): FrameMeter {
	let drawn = 0;
	// The times of the frames in the last second, oldest first.
	const recent: number[] = [];
	const forget = (now: number): void => {
		while (recent.length > 0 && now - (recent[0] ?? now) >= WINDOW_MS) recent.shift();
	};
	return {
		record(now) {
			drawn++;
			recent.push(now);
			forget(now);
		},
		get drawn() {
			return drawn;
		},
		perSecond(now) {
			forget(now);
			return recent.length;
		},
	};
}
