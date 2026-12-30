// Where a string of lights hangs across the top of an event's page: its wire, slung between points
// over the page's edge, and its bulbs along it.

export interface Bulb {
	readonly x: number;
	readonly y: number;
	/** Which of the string's colors it takes, from 0. */
	readonly color: number;
}

export interface Lights {
	/** The wire, as a path draws it. */
	readonly wire: string;
	readonly bulbs: readonly Bulb[];
}

/** How many colors the bulbs go through. */
export const LIGHT_COLORS = 4;

/**
 * A string across `width`, slung in as many arcs as `sags` has, each as deep as its own, with
 * `bulbs` in each. It starts and ends past the page's sides, so that no end of it shows.
 */
export function lights(width: number, sags: readonly number[], bulbs: number): Lights {
	const past = width * 0.04;
	const span = (width + 2 * past) / sags.length;
	let wire = '';
	const hung: Bulb[] = [];
	for (const [arc, sag] of sags.entries()) {
		const from = arc * span - past;
		// A quadratic curve hangs half as deep as its middle point.
		wire += `M${round(from)} 0Q${round(from + span / 2)} ${2 * sag} ${round(from + span)} 0`;
		for (let i = 0; i < bulbs; i += 1) {
			const t = (i + 0.5) / bulbs;
			hung.push({
				x: round(from + span * t),
				y: round(4 * sag * t * (1 - t)),
				color: hung.length % LIGHT_COLORS,
			});
		}
	}
	return { wire, bulbs: hung };
}

const round = (value: number): number => Math.round(value * 10) / 10;
