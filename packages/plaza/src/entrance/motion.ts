// How the entrance of one of Partydita's team plays, worked out without Three.js: when its beam of
// light comes down from the sky on them, how far down it has come, and how bright it is as it fades.
// None of it decides anything: who is on the team is the room's, and this only draws them coming in.

/**
 * The entrance's times, in seconds from when the beam sets off from the sky: it comes down onto them
 * by `drop`, when the confetti bursts and the fanfare plays, stays on them, and fades over `fade`
 * at the end of its `length`.
 */
export const ENTRANCE = { drop: 0.35, fade: 0.6, length: 3.2 } as const;

/**
 * How long, in seconds, the entrance waits for them to be drawn, as a newcomer is from their first
 * walk or at the plaza's entrance on the next frame: past it, it plays nothing.
 */
export const WAIT = 3;

/** How far down from the sky the beam has come `t` seconds in, from 0 to 1, easing out as it lands. */
export function beamReach(t: number): number {
	if (!(t > 0)) return 0;
	if (t >= ENTRANCE.drop) return 1;
	const left = 1 - t / ENTRANCE.drop;
	return 1 - left * left * left;
}

/**
 * How bright the beam is `t` seconds in, as a share of its brightest: whole until it fades, easing
 * to none by the end of its length, and none from then on.
 */
export function beamGlow(t: number): number {
	if (!(t >= 0) || t >= ENTRANCE.length) return 0;
	const fading = (t - (ENTRANCE.length - ENTRANCE.fade)) / ENTRANCE.fade;
	if (fading <= 0) return 1;
	return 1 - fading * fading * (3 - 2 * fading);
}

/** Whether the beam lands between `from` and `to` seconds in: once, as it reaches the ground. */
export const landsWithin = (from: number, to: number): boolean =>
	from < ENTRANCE.drop && to >= ENTRANCE.drop;
