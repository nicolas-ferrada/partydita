// The night's awards' English texts, the production client's own. Their keys are every key the game
// has, and a {name} in a text is a parameter. Every number on screen is the view's.
export const en = {
	// The ceremony's title, over every phase.
	title: 'Tonight’s Awards',
	// A phase this version of the app can't draw, as a newer server's.
	unknown: 'This part of the game doesn’t show in this version of the app. It goes on anyway.',
	// What each phase opens on: the title card, the award on screen's place among them, and the
	// night's table.
	introTitle: 'Tonight’s Awards!',
	awardOf: 'Award {n} of {total}',
	tableTitle: 'Tonight’s table',
} as const;
