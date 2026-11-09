// The camera's director: the view the camera frames, and the blend that takes it from one view to
// the next, so the camera never cuts, unless the player asks for less motion.
import { blendAt, stepBlend } from '../blend';
import { mixShots, type Shot } from '../shot';

/** A view the camera can frame: its shot for a canvas of `aspect`, width over height. */
export type View = (aspect: number) => Shot;

/** How quickly the camera moves to a new view, per second (see stepBlend): 90% in about 0.7 s. */
export const MOVE_RATE = 5.5;

/** This close to the end of a move, it's over: the camera is within a millimetre or so. */
const ARRIVED = 1e-4;

export interface Director {
	/** The view the camera frames, or is moving to. */
	readonly view: View;
	/** Whether the camera has arrived at its view. */
	readonly settled: boolean;
	/**
	 * Moves the camera to `view`, from wherever it is, even half way through another move, or with
	 * less motion, cuts to it. Given `aspect`, the canvas's shape now, the move sets off from the
	 * shot the camera frames now, held as it is however the canvas changes shape meanwhile: for a
	 * canvas that grows or shrinks with the move, whose views refit to every shape on the way would
	 * swing the camera back and forth.
	 */
	go(view: View, aspect?: number): void;
	/** Moves the camera on by `dt` seconds. */
	step(dt: number): void;
	/** The camera's shot now, on a canvas of `aspect`. */
	shot(aspect: number): Shot;
}

/**
 * A director framing `start`, which cuts to each new view while `lessMotion` says, as the move is
 * asked for, that the player asks for less motion: a move across the plaza is the most motion it
 * shows, and the host it draws in then changes shape at once too.
 */
export function createDirector(start: View, lessMotion: () => boolean = () => false): Director {
	let from = start;
	let to = start;
	// How far the move from `from` to `to` has gone: 1 once it's over.
	let progress = blendAt(1);
	const settled = (): boolean => progress.value === 1;
	const shot = (aspect: number): Shot =>
		settled() ? to(aspect) : mixShots(from(aspect), to(aspect), progress.value);
	return {
		get view() {
			return to;
		},
		get settled() {
			return settled();
		},
		go(view, aspect) {
			if (view === to) return;
			if (lessMotion()) {
				from = view;
				to = view;
				progress = blendAt(1);
				return;
			}
			if (aspect === undefined) {
				// The move under way stops where it is: both its ends follow the canvas's shape, and so
				// does where it stopped between them.
				const a = from;
				const b = to;
				const k = progress.value;
				from = settled() ? b : (shape) => mixShots(a(shape), b(shape), k);
			} else {
				const held = shot(aspect);
				from = () => held;
			}
			to = view;
			progress = blendAt(0);
			progress.goal = 1;
		},
		step(dt) {
			if (settled()) return;
			stepBlend(progress, MOVE_RATE, dt);
			if (1 - progress.value < ARRIVED) {
				progress = blendAt(1);
				from = to;
			}
		},
		shot,
	};
}
