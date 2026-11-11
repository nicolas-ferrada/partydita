// The performance budgets, the one place their numbers live. Only a leak fails the check: times
// depend on the machine it runs on, so they're reported against their budgets, and the reference
// devices are where they're held.

/** Bytes in a MB. */
export const MB = 1_000_000;

/** The first screen, on the throttled phone profiles, from the navigation's start. Reported. */
export const FIRST_SCREEN_MS = 2_500;

/** The 3D plaza's first frame, on the throttled phone profiles. Reported. */
export const PLAZA_MS = 5_000;

/**
 * The longest task, at load and as each chunk mounts, on the throttled phone profiles: a page held
 * longer misses taps and drops frames a player sees. Reported.
 */
export const LONG_TASK_MS = 250;

/**
 * How much the JS heap may grow over the soak, after garbage collection: what a session's own
 * records, such as the room's news, may add. More is a leak, and fails the check.
 */
export const HEAP_GROWTH = 5 * MB;

/**
 * How many more WebGL programs, textures or geometries the 3D plaza may hold after the soak than
 * before it: the soak ends where it began, so any more is a leak, and fails the check.
 */
export const WEBGL_GROWTH = 0;
