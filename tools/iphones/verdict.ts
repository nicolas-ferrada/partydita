// What the iPhones' check makes of a screen it measured: the square in the middle of the page, with
// what goes with it right under it, both whole on the page, and the square no smaller than it was.

/** An element's box on the page, in CSS pixels. */
export interface Box {
	readonly left: number;
	readonly top: number;
	readonly width: number;
	readonly height: number;
}

/** A game's stage as it stands on the page. */
export interface Stage {
	readonly page: { readonly width: number; readonly height: number };
	readonly square: Box;
	/** What goes with the square, as ¡Cambio!'s faces. */
	readonly side: Box;
}

/** How far a box may be from where it should, in CSS pixels: what rounding takes. */
const SLACK = 1;

const middleOf = (box: Box): number => box.left + box.width / 2;

function isWhole(box: Box, { width, height }: Stage['page']): boolean {
	return (
		box.left >= -SLACK &&
		box.top >= -SLACK &&
		box.left + box.width <= width + SLACK &&
		box.top + box.height <= height + SLACK
	);
}

/** What's wrong with the stage where the square's side was `recorded`, a line each: none is right. */
export function problemsOf(stage: Stage, recorded: number): string[] {
	const { page, square, side } = stage;
	const problems: string[] = [];
	const off = Math.round(middleOf(square) - page.width / 2);
	if (Math.abs(off) > SLACK) {
		problems.push(`the square is ${Math.abs(off)} px to the ${off < 0 ? 'left' : 'right'}`);
	}
	if (side.top < square.top + square.height - SLACK) problems.push("the faces aren't under it");
	if (!isWhole(square, page)) problems.push('the square goes past the page');
	if (!isWhole(side, page)) problems.push('the faces go past the page');
	if (square.width < recorded - SLACK) {
		problems.push(`the square shrank from ${recorded} px to ${Math.round(square.width)}`);
	}
	return problems;
}

/** How much of the page's width the square takes, as a whole percentage. */
export function shareOf({ page, square }: Stage): number {
	return Math.round((100 * square.width) / page.width);
}
