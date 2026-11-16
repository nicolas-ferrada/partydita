// The test build's date for the plaza: the day, and the hour if it says, that the page's address
// names, as `?plazaDate=2026-12-20` or `?plazaDate=2026-12-31T22:00`, in the device's time zone, from
// which the plaza's clock runs on, so that a tester sees a season's dressing on any day. Only a build
// made to allow it reads it (`VITE_PLAZA_TEST_DATES`).

/** The page's query parameter that names the date. */
export const PLAZA_DATE_PARAM = 'plazaDate';

const DATE = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?$/;

/**
 * The moment a page's query, such as `?plazaDate=2026-12-31T22:00`, names, in milliseconds since the
 * epoch, at the start of its day when it names no hour; undefined when it names none, or a day or an
 * hour that the calendar doesn't have.
 */
export function plazaDateIn(search: string): number | undefined {
	const match = DATE.exec(new URLSearchParams(search).get(PLAZA_DATE_PARAM) ?? '');
	if (!match) return undefined;
	const [year = 0, month = 0, day = 0, hour = 0, minute = 0] = match
		.slice(1)
		.map((part) => Number(part ?? 0));
	const date = new Date(year, month - 1, day, hour, minute);
	// A day past its month's end, or an hour the clocks skip, would roll over to another.
	const same =
		date.getFullYear() === year &&
		date.getMonth() === month - 1 &&
		date.getDate() === day &&
		date.getHours() === hour &&
		date.getMinutes() === minute;
	return same ? date.getTime() : undefined;
}

/**
 * The plaza's clock: `now`, or where the page's query names a date, a clock that starts there and
 * runs on as `now` does.
 */
export function plazaClock(search: string, now: () => number): () => number {
	const start = plazaDateIn(search);
	if (start === undefined) return now;
	const from = now();
	return () => start + (now() - from);
}
