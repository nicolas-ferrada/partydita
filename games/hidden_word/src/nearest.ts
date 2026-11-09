// Which of a few boxes on the screen is nearest to where another was, center to center: where the
// focus goes as the control that had it goes away, so that the keyboard and a gamepad carry on from
// about where they were.

/** A box on the screen, in CSS pixels, as `getBoundingClientRect()` gives it. */
export interface Box {
	readonly left: number;
	readonly top: number;
	readonly width: number;
	readonly height: number;
}

/** The index of the box among `boxes` whose center is nearest to `at`'s, or -1 with none. */
export function nearestTo(at: Box, boxes: readonly Box[]): number {
	const centerOf = (box: Box) => [box.left + box.width / 2, box.top + box.height / 2] as const;
	const [x, y] = centerOf(at);
	let nearest = -1;
	let distance = Infinity;
	boxes.forEach((box, index) => {
		const [bx, by] = centerOf(box);
		const away = Math.hypot(bx - x, by - y);
		if (away < distance) {
			distance = away;
			nearest = index;
		}
	});
	return nearest;
}
