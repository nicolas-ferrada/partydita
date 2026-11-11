// The test build's readout's English texts, which define its keys. A {name} in a text is a
// parameter.
export const en = {
	// How the plaza draws: its frames a second, its frames drawn and the screen's refresh rate.
	fps: '{fps} fps',
	frames: '{frames} frames drawn',
	refresh: '{hz} Hz screen',
	// The quality tier, by its name in the graphics setting, and the pixel ratio.
	quality: '{tier}, {ratio}×',
	// How the page loaded: the time from the navigation's start to the first screen, and to the
	// plaza's first frame.
	firstScreen: 'first screen: {time}',
	plaza: 'plaza’s first frame: {time}',
	// The tasks that held the page for over 50 ms since the navigation, with the longest's time
	// where there was one.
	longTasks: 'long tasks: {count}',
	longTasksLongest: 'long tasks: {count}, the longest {ms} ms',
	// The memory the page's JavaScript holds.
	heap: 'JS heap: {size}',
	seconds: '{seconds} s',
	megabytes: '{megabytes} MB',
	// In place of a value the browser doesn't report.
	unknown: '—',
} as const;
