// Back (Escape, a controller's B) while one of a phase's fields has the focus leaves the field,
// rather than the game, so that a player who only meant to stop typing stays at the table: the next
// Back goes on as usual. The focus moving from one of its fields to another keeps the claim.

/**
 * An attachment for an element that holds fields: while the focus is in it, Back takes the focus
 * out of it, through the game's `claimBack` (`GameContext.claimBack`).
 */
export function leaveOnBack(
	claimBack: (onBack: () => void) => () => void,
): (node: HTMLElement) => () => void {
	return (node) => {
		let release: (() => void) | undefined;
		const leave = (): void => {
			const focused = node.ownerDocument.activeElement;
			if (focused instanceof HTMLElement && node.contains(focused)) focused.blur();
		};
		const free = (): void => {
			release?.();
			release = undefined;
		};
		const claim = (): void => {
			release ??= claimBack(leave);
		};
		const left = (event: FocusEvent): void => {
			if (!(event.relatedTarget instanceof Node && node.contains(event.relatedTarget))) free();
		};
		node.addEventListener('focusin', claim);
		node.addEventListener('focusout', left);
		return () => {
			node.removeEventListener('focusin', claim);
			node.removeEventListener('focusout', left);
			free();
		};
	};
}
