// Which of the texts that come after the first screen the entry's code names by their keys: a text
// it named would be empty until they came, so each must be one the first screen waits for.

// The ways the build writes a string it's given, as a key passed to `t`.
const QUOTES = ["'", '"', '`'] as const;

/**
 * The keys of `keys` that `code` names as a whole string, in any of the quotes the build writes. A
 * key the code builds from parts, as a template, isn't seen.
 */
export function keysNamed(code: string, keys: readonly string[]): string[] {
	return keys.filter((key) => QUOTES.some((quote) => code.includes(`${quote}${key}${quote}`)));
}
