// The player's calendar: a moment as the device's clock and time zone tell it, and whether it falls
// within a span of the year, which may run across the year's end.

/** A moment in the year, in the player's time zone: its month, 1 to 12, its day, hour and minute. */
export interface LocalTime {
	readonly month: number;
	readonly day: number;
	readonly hour: number;
	readonly minute: number;
}

/** A moment a span starts or ends at: the start of a day, or an hour and minute of it. */
export interface Moment {
	readonly month: number;
	readonly day: number;
	readonly hour?: number;
	readonly minute?: number;
}

/** From when, included, until when, left out. Past the year's end when `until` comes before `from`. */
export interface Span {
	readonly from: Moment;
	readonly until: Moment;
}

/** The moment `ms`, since the epoch, falls on in the device's time zone, which is the player's. */
export function localTime(ms: number): LocalTime {
	const date = new Date(ms);
	return {
		month: date.getMonth() + 1,
		day: date.getDate(),
		hour: date.getHours(),
		minute: date.getMinutes(),
	};
}

/** The moment's place in the year: only their order counts, so every month may have 31 days. */
const place = ({ month, day, hour = 0, minute = 0 }: Moment): number =>
	((month * 32 + day) * 24 + hour) * 60 + minute;

/** Whether `t` falls within `span`, every year. */
export function within(t: LocalTime, { from, until }: Span): boolean {
	const at = place(t);
	const start = place(from);
	const end = place(until);
	return start <= end ? start <= at && at < end : at >= start || at < end;
}
