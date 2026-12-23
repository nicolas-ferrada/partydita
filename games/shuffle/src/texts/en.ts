// The Zapping's English texts, the production client's own, and the new client's in its voice where
// it had none. Their keys are every key the game has, and a {name} in a text is a parameter. Nothing
// here copies a server's limit or a number the views carry: each comes in as a parameter, and the
// round games' names come from the app.
export const en = {
	// The banner over every phase but the podium: the round, of the match's, after the round's game
	// while one plays; a round that counts double; and the points as the production client words them.
	round: 'Round {n}/{total}',
	gameRound: '{game} · {round}',
	double: '×2',
	points: '{count} pts',
	// A game this version of the app doesn't have, wherever the match names one.
	unknownGame: 'a game',
	// The game in a line, in its lobby, and its rules in three, behind the "?".
	description:
		'One short hand of each game, at random: a question, a hand of 21, a quick Tutti Frutti, a secret word… and it all adds up.',
	rule1: 'Short rounds of different games, at random.',
	rule2: 'Before each one, the wheel says what to do.',
	rule3: 'Each round scores by your place, and most points wins.',
	// A phase this version of the app can't draw, as a newer server's.
	unknown: 'This part of the game doesn’t show in this version of the app. It goes on anyway.',

	// The host's skip, in the spin and in a round, and the question it asks first.
	skip: 'Skip game',
	skipAsk: 'Skip {game}? The round doesn’t count and another game comes up.',

	// Each phase's own words: the game the wheel picked, a round's result, and the match's end.
	upNext: 'Up next…',
	// The spin's: the line for a game this version doesn't have, as it has none of its own, the last
	// round's warning, and the game the host just skipped, which this spin replaces.
	letsPlay: 'Let’s play!',
	lastRound: 'Last round: double points!',
	skipped: '{game} was skipped',
	roundResult: 'Round {n}: {game}',
	'phase.game_over': 'Shuffle over!',

	// The standings: the match points each place gets, as the API documents them, joined; each row's
	// place in the round just played; and one the round gave nothing.
	byPlace: 'By place: {points}',
	place: '#{n}',
	noPoints: 'no points',

	// One who watches a round follows someone: whom, the button on each of the round's people's faces
	// that follows them instead, and, at the standings, how the one followed did in it, their place
	// with English's ordinal ending, or that it gave them nothing.
	'follow.watching': 'You’re watching {name}',
	'follow.switch': 'Watch {name}',
	'follow.won': '{name} won the round!',
	'follow.placeSt': '{name} came {n}st',
	'follow.placeNd': '{name} came {n}nd',
	'follow.placeRd': '{name} came {n}rd',
	'follow.placeTh': '{name} came {n}th',
	'follow.none': '{name} got no points this round',

	// The podium: who won, their names joined, how a tie at the top was settled, and each row's
	// rounds won.
	and: 'and',
	'over.wonOne': '{names} wins!',
	'over.wonMany': '{names} win!',
	'over.tiebreak': 'Tiebreak: most rounds won',
	'over.shared': 'Shared victory',
	'over.roundsWonNone': 'no rounds won',
	'over.roundsWonOne': '1 round won',
	'over.roundsWon': '{count} rounds won',

	// The lobby: the advanced options, which the pace sets too.
	'lobby.pickGame': 'Pick a game',
	// With the games on, the Zapping needs more players than the room has: why Start is dimmed, under
	// it, and over it, under the options, how many it needs and the ways to get there.
	'lobby.fewShort': 'Not enough players',
	'lobby.fewest':
		'With these games, the Zapping needs {count} players. Add a bot, invite someone or pick other games.',
	// A public room's lobby: its wheel, as screen readers hear it, the games' names joined, and how
	// the match plays, its rounds from the options the room holds, the last one doubled or not.
	'lobby.wheelGames': 'A wheel with {games}',
	'lobby.wheel': 'Each round, the wheel picks a game · {count} rounds',
	'lobby.wheelDouble':
		'Each round, the wheel picks a game · {count} rounds, the last one counts double',
	'option.stages': 'Rounds',
	'option.games': 'Games that can come up (at least {min})',
	'option.gamesShort': 'Games',
	'option.allGames': 'All',
	'option.someGames': '{count} of {total}',
	'option.doubleLast': 'The last round counts double',
} as const;
