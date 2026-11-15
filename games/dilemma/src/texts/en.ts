// Dilemma's English texts, the production client's own. Their keys are every key the game has, and a
// {name} in a text is a parameter. Nothing here copies a server's limit: a game rule the API
// documents comes in as a parameter, and every number on screen is the view's.
export const en = {
	// The header over every phase: the dilemma's number, or the game's end.
	dilemmaOf: 'Dilemma {n}/{total}',
	'phase.game_over': 'Game over',
	// Points as the game words them: in the header's chip, everyone's points and the rankings.
	points: '{count} pts',
	// A list of names.
	and: 'and',
	// The game in a line, as it starts and in its lobby, and its rules in three, behind the "?".
	startLine: 'Tough calls: think like the table!',
	description: 'Two options, everyone picks at once: score for everyone who picks the same as you.',
	rule1: 'A tough call with two options comes up.',
	rule2: 'Pick one in secret; everyone picks at once.',
	rule3: 'You score a point for each player who picked the same; most points wins.',
	// A phase this version of the app can't draw, as a newer server's.
	unknown: 'This part of the game doesn’t show in this version of the app. It goes on anyway.',
	// One who has no seat this dilemma.
	watching: 'You’re watching this one: you play from the next',

	// Over the two options, in the pick and the reveal, and between them.
	question: 'Which one?',
	or: 'or',

	// The pick: how a match scores, that the pick can change, who picked, and the player's own.
	'choose.score': 'Score {points} for everyone who picks the same as you',
	'choose.change': 'You can change until the time runs out',
	'choose.picked': 'Picked {ready}/{total}',
	// One who picked, as a screen reader hears their chip in the table's row.
	'table.picked': 'picked',
	'choose.yourPick': 'Your pick',

	// The reveal: each option's share and how many picked it, the player's own line, and what's next.
	'reveal.share': '{share}%',
	'reveal.nobody': 'Nobody',
	'reveal.pickedOne': '1 picked it',
	'reveal.picked': '{count} picked it',
	'reveal.unanimous': 'Unanimous! +{points}',
	'reveal.likeYouOne': '1 picked like you +{points}',
	'reveal.likeYou': '{count} picked like you +{points}',
	// Someone in the audience, by their own vote, with no points, since the seat's aren't theirs.
	'reveal.unanimousVote': 'Unanimous!',
	'reveal.likeYouVoteOne': '1 picked like you',
	'reveal.likeYouVote': '{count} picked like you',
	'reveal.alone': 'Only you',
	'reveal.none': 'You didn’t pick',
	'reveal.next': 'Next dilemma',
	'reveal.results': 'Results',

	// The game's end.
	'over.wins': '{names} wins!',
	'over.win': '{names} win!',
	'over.nobody': 'Nobody scored',
	'over.dilemmas': 'This game’s dilemmas',
	// Each option's letter, before its words in the dilemmas played.
	'over.a': 'A',
	'over.b': 'B',

	// Why the room didn't take something, by the game's own codes: game-kit says those every game
	// says alike.
	'refused.watching': 'You’re watching this one.',

	// The lobby: the advanced options, which the pace sets too.
	'lobby.pickGame': 'Pick a game',
	'option.dilemmas': 'Dilemmas',
	'option.pickSec': 'Time to pick',
	'option.seconds': '{seconds} s',
} as const;
