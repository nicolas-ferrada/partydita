// Reads an error's stack, as the browser writes it, into frames.

export interface Frame {
	readonly function: string | undefined;
	readonly file: string;
	readonly line: number;
	readonly column: number;
}

/** The most frames kept, the innermost ones: a deeper stack only repeats itself, as in recursion. */
export const MAX_FRAMES = 50;

// Chrome and other V8 browsers: "    at name (file:1:2)" or "    at file:1:2".
const V8 = /^\s*at (?:(.+?) \()?(.+?):(\d+):(\d+)\)?$/;
// Safari and Firefox: "name@file:1:2", or "@file:1:2" with no name.
const AT_SIGN = /^(.*?)@(.+?):(\d+):(\d+)$/;

/**
 * The frames of `stack`, oldest first, as a report lists them, so the one that threw is last.
 * Lines that name no file, line and column, such as the message or native code, are left out.
 */
export function parseStack(stack: string): Frame[] {
	const frames: Frame[] = [];
	for (const line of stack.split('\n')) {
		const match = (/^\s*at /.test(line) ? V8 : AT_SIGN).exec(line.trim());
		if (!match) continue;
		const [, name, file = '', lineNumber = '', column = ''] = match;
		frames.push({
			function: name || undefined,
			file,
			line: Number(lineNumber),
			column: Number(column),
		});
		if (frames.length === MAX_FRAMES) break;
	}
	return frames.reverse();
}
