// Trivia's English texts, the production client's own, and two of the new client's in its voice.
// Their keys are every key the game has, and a {name} in a text is a parameter. Nothing here copies
// a server's limit or a number the views carry: each comes in as a parameter.
export const en = {
	// The header over every phase: the question's number, or the game's end.
	questionOf: 'Question {number}/{total}',
	'phase.game_over': 'Game over',
	// Points as the game words them: in the header's chip, everyone's points and the rankings.
	points: '{count} pts',
	// A list of names.
	and: 'and',
	// The game in a line, as it starts and in its lobby, and its rules in three, behind the "?".
	startLine: 'Against the clock: answer fast!',
	description: 'General knowledge: everyone answers at once, and speed counts.',
	rule1: 'Everyone answers the same question at once.',
	rule2: 'Pick an option: your first tap counts.',
	rule3: 'The faster you’re right, the more points: most points wins.',
	// A phase this version of the app can't draw, as a newer server's.
	unknown: 'This part of the game doesn’t show in this version of the app. It goes on anyway.',

	// A question: read alone until its options open, the player's answer sent, and who answered.
	'question.ready': 'Get ready…',
	'question.double': 'Double points!',
	'question.sent': 'Answer sent',
	'question.answered': '{ready}/{total} answered',
	// One who answered, as a screen reader hears their chip in the table's row.
	'table.answered': 'answered',
	// Someone in the audience, once they voted: the room keeps their last vote.
	'question.change': 'You can change until the time runs out',
	// One who has no seat this question.
	watching: 'You’re watching this one: you play from the next question',

	// The reveal: how the player did, and what comes next.
	'reveal.right': 'Correct! +{points}',
	// Someone in the audience, by their own vote, whose points the seat's aren't.
	'reveal.rightVote': 'Correct!',
	'reveal.wrong': 'Wrong',
	'reveal.none': 'No answer',
	'reveal.next': 'Next question',
	'reveal.last': 'Results',

	// Reporting a revealed question, by one of its reasons.
	'report.title': 'Report question',
	'report.wrong': 'The answer is wrong',
	'report.unclear': 'It’s unclear or has more than one answer',
	'report.other': 'Something else',
	'report.thanks': 'Thanks: we’ll check it',

	// The game's end: who won, how a tie at the top was settled, how many each got right, and the
	// questions played.
	'over.wonOne': '{names} won!',
	'over.wonMany': '{names} won!',
	'over.tiebreak': 'Tiebreak: more right answers',
	'over.shared': 'Shared victory',
	'over.right': '{right}/{total} right',
	'over.questions': 'Questions in this game',

	// Why the room didn't take something, by the game's own codes: game-kit says those every game
	// says alike.
	'refused.tooEarly': 'Wait for the options to open.',
	'refused.watching': 'You’re watching this question.',

	// The lobby: the advanced options, which the pace sets too.
	'lobby.pickGame': 'Pick a game',
	'option.questions': 'Questions',
	'option.categories': 'Categories',
	'option.allCategories': 'All',
	'option.someCategories': '{count} of {total}',
	'option.answerSec': 'Time to answer',
	'option.scoring': 'Scoring',
	'option.speed': 'Right answers and speed',
	'option.rightOnly': 'Right answers only',
	'option.doubleLast': 'The last question counts double',
	// The categories, by their ids, in the player's language: during a game, the views name them in
	// the room's content language.
	'category.geography': 'Geography',
	'category.history': 'History',
	'category.science': 'Science & Nature',
	'category.sports': 'Sports',
	'category.screen': 'Movies & TV',
	'category.culture': 'Music, Art & Food',
	'category.games': 'Video Games',
	'category.internet': 'Internet & Tech',
	'category.anime_comics': 'Anime & Comics',
	'category.latam': 'Latin America',
	'category.curiosities': 'Fun Facts',
} as const;
