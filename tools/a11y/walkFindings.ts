// What the walks make of what they read in the page: the rules each breaks, as findings the report
// lists beside axe-core's. Every one fails the check, as a serious one of axe-core's does: each
// keeps a player from a control, or moves what they asked to keep still.
import type { Finding } from './verdict.ts';
import type { Control, FootReading, LayerReading, Stop, ZoomReading } from './walker.ts';

/** A stop of the Tab walk, with its accessible name and how it looks once the focus left it. */
export interface TabStop extends Stop {
	/** As the browser's accessibility tree names it. */
	readonly name: string;
	/** How it looks with the focus gone, or null where the walk never read it so. */
	readonly leftLooks: string | null;
}

/** The Tab walk through a state: its enabled controls, and the stops, in order. */
export interface TabWalk {
	readonly controls: readonly Control[];
	readonly stops: readonly TabStop[];
	/** Whether Tab came back round to a stop it had been on. */
	readonly cycled: boolean;
}

/**
 * The layer a state opened, closed with Escape, then opened with A and closed with B. A layer may
 * ask first instead, as one that would lose something does: then a second Escape closes what asked.
 */
export interface LayerWalk {
	/** What opened it, as the report names it. */
	readonly opener: string;
	/** As the state settled, before the walks. */
	readonly settled: LayerReading;
	readonly escape: LayerReading;
	/** After a second Escape, where the first asked first. */
	readonly again?: LayerReading;
	/** After A, where Escape closed it. */
	readonly a?: LayerReading;
	/** After B, where A opened it again. */
	readonly b?: LayerReading;
}

/** Each walk's rule, in a line, by its id. */
export const WALK_RULES = {
	'tab-reach': 'Tab must reach every enabled control',
	'tab-cycle': 'Tab must come back round to where it started',
	'focus-name': 'Every Tab stop must have an accessible name',
	'focus-indicator': 'Every Tab stop must draw a visible focus indicator',
	'focus-on-screen': 'Every Tab stop must show once the browser scrolls to it',
	'focus-covered': 'No Tab stop may be covered by something else',
	'pad-reach': 'The d-pad must reach the controls Tab reaches, and no others',
	'layer-escape': 'Escape must close the top layer and give the focus back to what opened it',
	'layer-pad': 'A must open the layer again from what opened it, and B close it as Escape does',
	'less-motion': 'With less motion asked for, nothing may move once the state settles',
	'zoom-reflow': 'At 200% zoom, the page must not be wider than the screen',
	'zoom-whole': 'At 200% zoom, every control must scroll whole into sight',
	'foot-press': 'A foot stuck over what scrolls must let a press on its clear edges through',
	'foot-end': 'At the end of what scrolls, a foot stuck over it must cover none of it',
	'foot-fit': 'Where the look asks it, what a foot sticks over must fit the screen, scrolling none',
} as const;

export type WalkRule = keyof typeof WALK_RULES;

/** A finding of a walk's, where it has targets: none otherwise. */
function finding(rule: WalkRule, targets: readonly string[]): Finding[] {
	return targets.length === 0
		? []
		: [{ rule, impact: 'serious', help: WALK_RULES[rule], targets: [...new Set(targets)] }];
}

/** What the Tab walk finds: a control it missed, and a stop that doesn't show as it must. */
export function tabFindings(walk: TabWalk): Finding[] {
	const reached = new Set(walk.stops.map((stop) => stop.key));
	return [
		...finding(
			'tab-reach',
			walk.controls.filter((control) => !reached.has(control.key)).map(({ what }) => what),
		),
		...finding('tab-cycle', walk.cycled ? [] : [`after ${walk.stops.length} stops`]),
		...finding(
			'focus-name',
			walk.stops.filter((stop) => stop.name.trim() === '').map(({ what }) => what),
		),
		...finding(
			'focus-indicator',
			walk.stops.filter((stop) => stop.leftLooks === stop.looks).map(({ what }) => what),
		),
		...finding(
			'focus-on-screen',
			walk.stops.filter((stop) => !stop.onScreen).map(({ what }) => what),
		),
		...finding(
			'focus-covered',
			walk.stops.flatMap(({ what, coveredBy }) =>
				coveredBy === null ? [] : [`${what} under ${coveredBy}`],
			),
		),
	];
}

/**
 * The controls the d-pad must reach: every enabled control, and every Tab stop, each once by its
 * key.
 */
export function padWanted(walk: TabWalk): Control[] {
	const wanted = new Map<string, Control>();
	for (const control of [...walk.controls, ...walk.stops]) {
		if (!wanted.has(control.key)) wanted.set(control.key, control);
	}
	return [...wanted.values()];
}

/** What the d-pad's walk finds: what it missed of what it must reach, and what it reached besides. */
export function padFindings(walk: TabWalk, reached: readonly Control[]): Finding[] {
	const wanted = padWanted(walk);
	const got = new Set(reached.map(({ key }) => key));
	const known = new Set(wanted.map(({ key }) => key));
	return finding('pad-reach', [
		...wanted.filter(({ key }) => !got.has(key)).map(({ what }) => what),
		...reached.filter(({ key }) => !known.has(key)).map(({ what }) => `${what} (not by Tab)`),
	]);
}

/** Whether the top layer closed, and the focus went back to what opened it. */
function closed(walk: LayerWalk, now: LayerReading): boolean {
	const { settled } = walk;
	// Where the layer took the focus, what took it shows no more, as a confirmation inside a
	// screen that closes without the screen.
	const tookFocus = settled.focus !== 'nothing' && !settled.onOpener;
	return now.onOpener && (now.layers < settled.layers || (tookFocus && !now.settledShows));
}

/** Whether the layer opened again as the state had it. */
function reopened(walk: LayerWalk, now: LayerReading): boolean {
	return now.layers === walk.settled.layers && (walk.settled.onOpener || !now.onOpener);
}

/** Whether Escape asked first: a layer over the one the state opened, which took the focus. */
export function askedFirst(walk: LayerWalk): boolean {
	return walk.escape.layers > walk.settled.layers && !walk.escape.onSettled;
}

/**
 * What closing the top layer finds: Escape and B that don't close it, A that doesn't open it, and
 * a second Escape that doesn't close what the first asked, with the focus back where it was.
 */
export function layerFindings(walk: LayerWalk): Finding[] {
	const { opener, escape, again, a, b } = walk;
	if (askedFirst(walk)) {
		const back = again && again.layers === walk.settled.layers && again.onSettled;
		return again && !back
			? finding('layer-escape', [
					`${opener}: Escape asked first, then left the focus on ${again.focus}`,
				])
			: [];
	}
	if (!closed(walk, escape)) {
		return finding('layer-escape', [`${opener}: Escape left the focus on ${escape.focus}`]);
	}
	if (a && !reopened(walk, a)) {
		return finding('layer-pad', [`${opener}: A left the focus on ${a.focus}, the layer shut`]);
	}
	if (b && !closed(walk, b)) {
		return finding('layer-pad', [`${opener}: B left the focus on ${b.focus}`]);
	}
	return [];
}

/** What runs once the state settled with less motion asked for. */
export function motionFindings(moving: readonly string[]): Finding[] {
	return finding('less-motion', moving);
}

/** What the page zoomed in shows: wider than the screen, and controls that can't show whole. */
export function zoomFindings(zoom: ZoomReading): Finding[] {
	const wider =
		zoom.wider === 0
			? []
			: zoom.sticking.length > 0
				? zoom.sticking
				: [`the page, by ${zoom.wider} px`];
	return [
		...finding('zoom-reflow', wider),
		...finding(
			'zoom-whole',
			zoom.notWhole.map(({ what, why }) => `${what}: ${why}`),
		),
	];
}

/**
 * What a foot stuck over what scrolls finds, as a lobby's Start bar: clear edges that take a press
 * meant for what shows through them, what it covers once what it sticks over is at its end, and
 * where the look asks that what it sticks over fit the screen (`fits`), as a game's lobby on a
 * short phone, that it scrolls.
 */
export function footFindings(foot: FootReading, fits = false): Finding[] {
	return [
		...finding('foot-press', foot.pressed),
		...finding('foot-end', foot.covered),
		...finding('foot-fit', fits ? foot.scrolls : []),
	];
}
