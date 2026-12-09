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
	// The night's champion, who scored the most night points, heading the night's table and on its
	// postcard: one, several sharing it, joined by "and", or the player alone, on their own screen.
	champion: '{names} won the night!',
	champions: '{names} won the night!',
	championYou: 'You won the night!',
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

	// Over an award's title: the game it's about, by that game's own name, which the app gives; the
	// night itself, for the night's own awards; or another game, for one this version doesn't know.
	night: 'The night',
	anotherGame: 'Another game',
	// Under the award's title, until its winners show.
	drumroll: 'And the award goes to…',
	// What an award that quotes it says was written, and where.
	quote: '“{text}” · {context}',
	// The MVP's moment, under its title: its winners, the last two joined by "and", and its line.
	momentDetail: '{names} · {line}',
	and: 'and',

	// Each award's title and line, by the id the API gives it, from the view's number, {n}: a line
	// whose key ends in "One" is its line for 1. The fastest answer's seconds are written with one
	// decimal, its whole and its tenth on either side of the language's decimal mark.
	'award.lucky': 'Lucky Charm',
	'award.lucky.lineOne': 'A 21 from the deal',
	'award.lucky.line': '21 from the deal {n} times',
	'award.kamikaze': 'Kamikaze',
	'award.kamikaze.line': 'Went over 21 {n} times',
	'award.dealer_hates_you': 'The Dealer Hates You',
	'award.dealer_hates_you.line': '{n} hands lost',
	'award.on_the_edge': 'Always on the Edge',
	'award.on_the_edge.line': '{n} hands on 20',
	'award.random_guess': 'Wild Guesser',
	'award.random_guess.line': '{n} wrong answers',
	'award.encyclopedia': 'Walking Encyclopedia',
	'award.encyclopedia.line': '{n} right answers',
	'award.fastest': 'Fastest in the West',
	'award.fastest.line': 'Got it right in {whole}.{tenth} seconds',
	'award.framed': 'Always Suspected',
	'award.framed.line': '{n} votes against them while innocent',
	'award.detective': 'Detective',
	'award.detective.line': 'Voted for the impostor {n} times',
	'award.liar': 'Professional Liar',
	'award.liar.lineOne': 'Got away once as the impostor',
	'award.liar.line': 'Got away {n} times as the impostor',
	'award.judge': 'Merciless Judge',
	'award.judge.line': '{n} objections',
	'award.trigger': 'Trigger Happy',
	'award.trigger.line': 'Called STOP! {n} times',
	'award.basta_burn': 'STOP! Backfired',
	'award.basta_burn.lineOne': 'Their STOP! cost them the round',
	'award.basta_burn.line': 'Their STOP! cost them {n} rounds',
	'award.unique': 'One of a Kind',
	'award.unique.line': '{n} answers nobody else had',
	'award.voided': 'Most Rejected',
	'award.voided.line': '{n} answers rejected by the table',
	'award.telepath': 'Mind Reader',
	'award.telepath.line': 'Guessed the exact number {n} times',
	'award.no_mercy': 'No Mercy',
	'award.no_mercy.line': 'Gave {n} ones',
	'award.softie': 'Everything’s a 10',
	'award.softie.line': 'Gave {n} tens',
	'award.crystal_clear': 'Crystal Clear',
	'award.crystal_clear.line': 'The table read {n} of their buts',
	'award.called_it': 'Called It',
	'award.called_it.lineOne': 'Guessed 1 whole word',
	'award.called_it.line': 'Guessed {n} whole words',
	'award.fearless': 'Fearless',
	'award.fearless.line': 'Guessed the word with {n} letters still hidden',
	'award.hot_air': 'Full of Hot Air',
	'award.hot_air.line': '{n} letters and words that weren’t it',
	'award.popper': 'Balloon Popper',
	'award.popper.lineOne': 'Popped the balloon',
	'award.popper.line': 'Popped the balloon {n} times',
	'award.odd_one_out': 'Odd One Out',
	'award.odd_one_out.line': 'Alone against the table {n} times',
	'award.hive_mind': 'Hive Mind',
	'award.hive_mind.line': 'Went with the majority {n} times',
	'award.disputed': 'Most Controversial Answer',
	'award.disputed.line': '{n} objections',
	'award.misread': 'Lost in Translation',
	'award.misread.line': 'The table missed it by a mile',
	'award.all_rounder': 'All-Rounder',
	'award.all_rounder.line': 'Won in {n} different games',
	'award.lantern': 'Consolation Prize',
	'award.lantern.lineOne': 'Last of the night, with 1 point',
	'award.lantern.line': 'Last of the night, with {n} points',
	'award.mvp': 'MVP of the Night',
	'award.mvp.lineOne': '1 point all night',
	'award.mvp.line': '{n} points all night',
	// An award this version doesn't know, as a newer server's: its line is its number alone.
	'award.new': 'A new award',
	'award.new.line': '{n}',

	// The night's table: under each one's name, the games they played, Zapping rounds counting one
	// each, and the games they won; past the icons of the awards they took, how many more; their
	// points; and, unfolded at a press on the icons, each award they took, by its title and its game.
	tableGamesOne: '1 game',
	tableGames: '{count} games',
	tableWinsNone: 'no wins',
	tableWinsOne: '1 win',
	tableWins: '{count} wins',
	tableLine: '{games} · {wins}',
	tableMore: '+{count}',
	points: '{count} pts',
	tableAward: '{title} · {game}',
	// What the press on a row's icons unfolds, as a screen reader names it.
	tableAwardsOf: '{name}’s awards',

	// Under the night's table, sharing the night's postcard, and the postcard's title over its date.
	shareNight: 'Share the night',
	postcardTitle: 'Game night',
} as const;
