// How much a line of words shrinks to fit its room, as the production client's labels scale down
// rather than wrap: never grown, and left as they are until both are laid out, so that words in a
// place not yet drawn never vanish.

/** The scale, from 0 to 1, at which words `natural` wide fit in `room`, both in CSS pixels. */
export function fitScale(natural: number, room: number): number {
	if (natural <= 0 || room <= 0 || natural <= room) return 1;
	return room / natural;
}
