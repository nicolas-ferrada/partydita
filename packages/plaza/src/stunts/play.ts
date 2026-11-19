// The stunts that play on the plaza's characters: on whom, how far into each, and drawing each over
// its character's own pose, its face and its soot too, while it plays. Several may play on one
// character at once, each over the ones before, and a new one of a kind takes over from one under
// way. Each is quickened to fit the time it's given, makes its sounds as it reaches them, and ends
// where its character's own pose has it; one ended early eases back to it, or with less motion,
// where each is a still pose, is gone at once. A launch runs back on foot along the plaza's own
// path, found as it flies, and those at the table of one alone with the crickets turn to stare at
// them. Nothing it does goes anywhere but the screen.
import type { Overlay } from '../avatars/avatars';
import type { Pose } from '../avatars/pose';
import type { Point } from '../nav/grid';
import type { StuntMove, StuntName } from './list';
import {
	applyStunt,
	covered,
	launchTimes,
	lookOnPose,
	paceWithin,
	rimFor,
	runTime,
	restStunt,
	sooty,
	stillLookOn,
	stillPose,
	stuntBeats,
	stuntLength,
	stuntMood,
	stuntPose,
	type Beat,
	type Place,
	type RunBack,
	type StuntSound,
} from './motion';
import { routeLength } from './route';

/**
 * How many launches' ways back it finds on a frame at most, so that a table launched at once never
 * stalls one: a way across the plaza takes about a third of a millisecond to find on a PC.
 */
const ROUTES_PER_FRAME = 2;

/** How long a stunt ended early takes to ease back to its character's own pose, in seconds. */
export const EASE_BACK = 0.25;

/** A stunt playing, as whatever draws more of it reads it. */
export interface PlayingStunt {
	/** Its character, by its id in the crowd. */
	readonly avatar: number;
	readonly move: StuntMove;
	/** How far into it, in seconds at its own pace. */
	readonly t: number;
	/** How much of it shows: 1, down to 0 as it eases back once it's ended early. */
	readonly weight: number;
	/** Where its character was as it started, once it's drawn. */
	readonly from: Place | null;
	/** The way its character faces to face the close-up's camera, if it's at a table (StuntPlace). */
	readonly shownTo: number | null;
	/** A launch's way back on foot, once it's found, if one is (StuntPlace). */
	readonly back: RunBack | null;
	/**
	 * Whom its character looks on at, by their id in the crowd, as one at their table who stares at
	 * them while they're alone with the crickets (`StuntHow.onlookers`), or null: one looking on
	 * draws nothing besides, makes no sound, and keeps its own face.
	 */
	readonly watching: number | null;
}

/** How a stunt plays besides its time, each part left out where it doesn't. */
export interface StuntHow {
	/** The way each of those it plays on faces to face the close-up's camera, at a table. */
	readonly shownTo?: (avatar: number) => number | null;
	/** How long, in seconds, it has to be over by: a launch runs back quicker to be. */
	readonly until?: number;
	/**
	 * Those who look on at each of those it plays on, by their ids in the crowd, as those at their
	 * table turn to stare at one alone with the crickets. Whoever it plays on never looks on.
	 */
	readonly onlookers?: (avatar: number) => readonly number[];
}

export interface StuntPlayer {
	/**
	 * Plays `move` on each of `avatars`, by their ids in the crowd, what a moment shows of it for no
	 * longer than `within` seconds, quickened to fit (`paceWithin`), as `how` says: from the next
	 * frame drawn, where each one is then, to the side the close-up looks at each from, and a launch
	 * running back by its `until`. Returns the function that ends it early.
	 */
	play(avatars: readonly number[], move: StuntMove, within: number, how?: StuntHow): () => void;
	/** Moves each stunt on by `dt` seconds: its sounds as it reaches them, and its end. */
	step(dt: number): void;
	/** Ends every stunt, at once. */
	endAll(): void;
	/** Each stunt playing now, in the order they started. */
	readonly playing: readonly PlayingStunt[];
}

export interface StuntPlayerOptions {
	/** Draws a stunt over its character, or with null, the character as itself again. */
	readonly overlay: (avatar: number, over: Overlay | null) => void;
	/** The ground's height at (x, z). */
	readonly ground: (x: number, z: number) => number;
	/** With less motion: each stunt is a still pose for its time. */
	readonly still: boolean;
	/** Plays one of the stunts' sounds, once, however many reach it on one step. */
	readonly sound: (sound: StuntSound) => void;
	/** Told the stunts playing, by name, whenever that changes. */
	readonly onChange?: (names: readonly StuntName[]) => void;
	/**
	 * The plaza's own way on foot from `from` to `to` (`routeBack`), which a launch runs back along,
	 * empty where there's none: then it hops back. Left out, every launch hops back.
	 */
	readonly route?: (from: Point, to: Point) => readonly Point[];
}

interface Running extends PlayingStunt {
	length: number;
	readonly pace: number;
	beats: readonly Beat[];
	back: RunBack | null;
	/** Whether a launch's way back was looked for. */
	routed: boolean;
	readonly until: number | undefined;
	t: number;
	weight: number;
	from: Place | null;
	/** How long it has played, in seconds on the plaza's clock. */
	age: number;
	/** How many of its beats have sounded. */
	sounded: number;
	/** How long it has eased back since it was ended early, or null while it plays on. */
	easing: number | null;
	/** The stunt of whom it looks on at, whose start it turns to, for one looking on. */
	readonly watched: Running | null;
}

/** For one plaza, as long as it lives. */
export function createStuntPlayer({
	overlay,
	ground,
	still,
	sound,
	onChange,
	route,
}: StuntPlayerOptions): StuntPlayer {
	const running: Running[] = [];
	/**
	 * The face, the soot and whether what it wears on its head is covered, that each character with a
	 * stunt shows, by its id in the crowd.
	 */
	const shown = new Map<number, Omit<Overlay, 'pose'>>();
	let names = '';
	// Kept from frame to frame, so that drawing and stepping make no garbage.
	const moves = restStunt();
	const now = { x: 0, y: 0, z: 0, facing: 0 };
	const place = {
		from: now as Place,
		now: now as Place,
		ground: 0,
		shownTo: null as number | null,
		back: null as RunBack | null,
	};
	const heard = new Set<StuntSound>();
	const touched = new Set<number>();

	/** Draws every stunt on `avatar` over its own pose, each over the ones before it. */
	const drawOn = (avatar: number, out: Pose): void => {
		now.x = out.x;
		now.y = out.y;
		now.z = out.z;
		now.facing = out.facing;
		place.ground = ground(now.x, now.z);
		for (const r of running) {
			if (r.avatar !== avatar) continue;
			r.from ??= { ...now };
			if (r.watched) {
				// Until whom it looks on at is drawn, it doesn't know where they sit.
				const toward = r.watched.from;
				if (!toward) continue;
				const pose = still ? stillLookOn(toward, now, moves) : lookOnPose(r.t, toward, now, moves);
				applyStunt(pose, out, r.weight);
				continue;
			}
			place.from = r.from;
			place.shownTo = r.shownTo;
			place.back = r.back;
			const pose = still ? stillPose(r.move, moves) : stuntPose(r.move, r.t, place, moves);
			applyStunt(pose, out, r.weight);
		}
	};

	/**
	 * Gives `avatar` the face and the soot of its stunts now, and what they cover of its head, if
	 * that changed, or itself back.
	 */
	const show = (avatar: number): void => {
		let latest: Running | undefined;
		let dark = false;
		let bare = false;
		for (const r of running) {
			if (r.avatar !== avatar) continue;
			latest = r;
			dark ||= sooty(r.move);
			// Uncovered as one ended early eases back, so that what it wears shows again with it.
			bare ||= r.easing === null && covered(r.move, r.t, still);
		}
		if (!latest) {
			if (shown.delete(avatar)) overlay(avatar, null);
			return;
		}
		// One looking on keeps its own face, a reaction's included.
		const mood = latest.watched ? null : stuntMood(latest.move, still ? 0 : latest.t);
		const was = shown.get(avatar);
		if (was && was.mood === mood && was.sooty === dark && was.bare === bare) return;
		shown.set(avatar, { mood, sooty: dark, bare });
		overlay(avatar, { mood, sooty: dark, bare, pose: (out) => drawOn(avatar, out) });
	};

	/** Says which stunts play, by name, if that changed. */
	const tell = (): void => {
		const playing = [...new Set(running.map(({ move }) => move.stunt))];
		const key = playing.join(' ');
		if (key === names) return;
		names = key;
		onChange?.(playing);
	};

	const drop = (r: Running): void => {
		const i = running.indexOf(r);
		if (i >= 0) running.splice(i, 1);
	};

	/**
	 * Finds launch `r`'s way back on foot, from where it climbs out onto the fountain's rim to where
	 * it was, and how long it runs, which makes it last that long.
	 */
	const findRoute = (r: Running): void => {
		r.routed = true;
		if (r.move.stunt !== 'launched' || !r.from || !route || still) return;
		const way = route(rimFor(r.from, r.shownTo), r.from);
		if (way.length < 2) return;
		const back = { route: way, time: runTime(r.move.to, routeLength(way), r.pace, r.until) };
		r.back = back;
		r.length = stuntLength(r.move, back);
		r.beats = stuntBeats(r.move, back);
	};

	/** A new one of a kind takes over from one under way on `avatar`. */
	const takeOver = (avatar: number, move: StuntMove): void => {
		for (let i = running.length - 1; i >= 0; i--) {
			const r = running[i];
			if (r?.avatar === avatar && r.move.stunt === move.stunt) running.splice(i, 1);
		}
	};

	return {
		play(avatars, move, within, how = {}) {
			const started: Running[] = [];
			const cast = new Set(avatars);
			const pace = paceWithin(move, within);
			for (const avatar of cast) {
				takeOver(avatar, move);
				const r: Running = {
					avatar,
					move,
					length: stuntLength(move),
					pace,
					beats: stuntBeats(move),
					t: 0,
					weight: 1,
					from: null,
					shownTo: how.shownTo?.(avatar) ?? null,
					back: null,
					watching: null,
					watched: null,
					routed: move.stunt !== 'launched' || still,
					until: how.until,
					age: 0,
					sounded: 0,
					easing: null,
				};
				running.push(r);
				started.push(r);
				show(avatar);
			}
			// Those who look on at them, each at the first whose table it sits at: in time with
			// them, silent.
			const looking = new Set<number>();
			for (const watched of started.slice()) {
				for (const avatar of how.onlookers?.(watched.avatar) ?? []) {
					if (cast.has(avatar) || looking.has(avatar)) continue;
					looking.add(avatar);
					takeOver(avatar, move);
					const r: Running = {
						...watched,
						avatar,
						beats: [],
						shownTo: null,
						watching: watched.avatar,
						watched,
					};
					running.push(r);
					started.push(r);
					show(avatar);
				}
			}
			tell();
			return () => {
				for (const r of started) {
					if (!running.includes(r) || r.easing !== null) continue;
					if (still) drop(r);
					else r.easing = 0;
					show(r.avatar);
				}
				tell();
			};
		},
		step(dt) {
			const before = running.length;
			if (before === 0) return;
			heard.clear();
			touched.clear();
			// Their ways back, a few a frame as they fly, or at once for one about to set off.
			let routes = ROUTES_PER_FRAME;
			for (const r of running) {
				if (r.routed || !r.from || r.move.stunt !== 'launched') continue;
				const due = (r.age + dt) * r.pace >= launchTimes(r.move.to).back;
				if (routes <= 0 && !due) continue;
				routes--;
				findRoute(r);
			}
			for (let i = running.length - 1; i >= 0; i--) {
				const r = running[i];
				if (!r) continue;
				touched.add(r.avatar);
				if (r.easing !== null) {
					r.easing += dt;
					r.weight = Math.max(0, 1 - r.easing / EASE_BACK);
					if (r.easing >= EASE_BACK) running.splice(i, 1);
					continue;
				}
				r.age += dt;
				r.t = Math.min(r.length, r.age * r.pace);
				for (; r.sounded < r.beats.length; r.sounded++) {
					const beat = r.beats[r.sounded];
					if (!beat || beat.at > r.t) break;
					heard.add(beat.sound);
				}
				if (r.age * r.pace >= r.length) running.splice(i, 1);
			}
			for (const avatar of touched) show(avatar);
			if (running.length !== before) tell();
			for (const name of heard) sound(name);
		},
		endAll() {
			if (running.length === 0) return;
			const avatars = new Set(running.map(({ avatar }) => avatar));
			running.length = 0;
			for (const avatar of avatars) show(avatar);
			tell();
		},
		playing: running,
	};
}
