// The focus as a layer covers a screen: covering it takes the focus from whatever had it there, so
// it's kept as the layer comes, and given back as the layer goes, for the keyboard and a gamepad to
// carry on from where they were.

/**
 * Follows `covered` for the component that calls it: where the focus was as it turns true, and back
 * there as it turns false.
 */
export function returnFocus(covered: () => boolean): void {
	let opener: HTMLElement | null = null;
	// Before the screen is covered, which takes the focus away.
	$effect.pre(() => {
		if (!covered() || opener !== null) return;
		const active = document.activeElement;
		opener = active instanceof HTMLElement && active !== document.body ? active : null;
	});
	// Once it's uncovered, which it can take the focus again.
	$effect(() => {
		if (covered() || opener === null) return;
		const back = opener;
		opener = null;
		if (back.isConnected) back.focus();
	});
}
