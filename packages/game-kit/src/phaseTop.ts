// Where a game's phase opens in what it scrolls in. The frame's body stays as one phase gives way to
// the next, and so would its scroll, so a phase would open scrolled the way the last one was left, as
// a podium after a long list of standings. Each phase opens at its top instead, as the production
// client's screens do. A fresh view of the same phase is no new phase: the scroll stays where the
// player left it.

/** What a phase scrolls in: how far down it is, in pixels. */
export interface Scrolled {
	scrollTop: number;
}

/**
 * Follows the phase that the frame's `enter` names: as another one comes in than the last, `body`
 * goes back to its top. The first one opens where the page has it, and the phase is known even
 * before `body` is drawn.
 */
export function phaseTop(): (enter: string, body: Scrolled | undefined) => void {
	let shown: string | undefined;
	return (enter, body) => {
		if (shown !== undefined && enter !== shown && body) body.scrollTop = 0;
		shown = enter;
	};
}
