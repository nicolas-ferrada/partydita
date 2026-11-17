// A radio group whose holder decides what a pick does: the browser checks the radio pressed by
// itself, and where the pick doesn't take at once, as a language whose texts are still on their
// way, the one picked before is checked again, so that what shows is what the holder says.

/** The part of a radio button this sets. */
export interface Radio {
	checked: boolean;
}

/** Checks, among a group's radios in the order of its choices, the one of `current`, no other. */
export function keepCurrent<Value>(
	radios: Iterable<Radio>,
	choices: readonly Value[],
	current: Value | undefined,
): void {
	let i = 0;
	for (const radio of radios) {
		radio.checked = choices[i] === current;
		i += 1;
	}
}
