// Which of a lobby's option chips has its choices open, shared by the chips in one row of them
// (OptionChips.svelte), so that opening one closes the one open before.

/** The key the row of chips shares which one is open under. */
export const OPEN_CHIP = Symbol('open chip');

/** Which chip of the row has its choices open, by its id, or null for none. */
export interface OpenChip {
	open: string | null;
}
