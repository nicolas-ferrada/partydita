// The rounded letters an event's page draws its big words and its buttons in, over the theme's own
// type: each step keeps its size and its line, so that the shared controls take them too. The words
// to read at length stay in Roboto.

const STEPS = [
	'display',
	'title',
	'heading',
	'subheading',
	'label',
	'button',
	'button-small',
	'chip',
] as const;

/** Writes the page's own type over the theme's, which is on `root` already. */
export function applyPartyType(root: HTMLElement): void {
	const { style } = root;
	const font = `Fredoka, ${style.getPropertyValue('--ui-font')}`;
	style.setProperty('--event-font', font);
	for (const step of STEPS) {
		const name = `--ui-text-${step}`;
		style.setProperty(
			name,
			style.getPropertyValue(name).replace(style.getPropertyValue('--ui-font'), font),
		);
	}
}
