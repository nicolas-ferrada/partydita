// The test build's demo of the drawing pad's English texts, which define its keys.
export const en = {
	// What the drawing weighs as it would be sent, to judge the format on real strokes.
	readout: '{strokes} strokes · {points} points · {bytes} bytes',
	// Draws the drawing again, stroke by stroke, as a game's reveal would.
	replay: 'Replay the drawing',
} as const;
