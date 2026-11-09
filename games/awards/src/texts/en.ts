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
	// Under the title card's title: how many games the night played, Zapping rounds counting one
	// each, and for how long, as one of the two lengths under it.
	introSummaryOne: '1 game in {time}',
	introSummary: '{games} games in {time}',
	durationMinutes: '{m} min',
	durationHours: '{h} h {m} min',
	// The title card of a ceremony with no award, which goes straight to the night's table.
	introNone: 'No awards this time: play a little more.',
	// The host's way on, under the title card and each award.
	next: 'Next',
} as const;
