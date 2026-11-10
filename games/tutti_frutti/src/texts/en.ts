// Tutti Frutti's English texts, the production client's own. Their keys are every key the game has,
// and a {name} in a text is a parameter. Nothing here copies a server's limit: a rule the API
// documents comes in as a parameter, and a refusal says what it didn't take.
import { en as deck } from '../deck/en';

export const en = {
	// The header over every phase: the phase's title, the round and the points.
	'phase.category_write': 'Write your categories',
	'phase.category_draw': 'Category draw',
	'phase.writing': 'Write!',
	'phase.closing': 'STOP!',
	'phase.review': 'Review',
	'phase.round_result': 'End of round',
	'phase.game_over': 'Game over',
	round: 'Round {round}/{total}',
	points: '{count} pts',
	// The game in a line, as it starts and in its lobby, and its rules in three, behind the "?".
	startLine: 'One letter, many categories: start writing!',
	description: 'One letter, many categories. First to finish yells STOP!',
	rule1: 'A letter comes up: fill each category with a word that starts with it.',
	rule2: 'Once they’re all filled, call STOP! and the round ends.',
	rule3: 'Most points wins, and an answer nobody else wrote is worth double.',
	// A phase this version of the app can't draw, as a newer server's.
	unknown: 'This part of the game doesn’t show in this version of the app. It goes on anyway.',
	// One who has no seat this round.
	watching: 'You’re watching: you’ll play from the next round',

	// The writing: the round's letter as it opens, each category's field, and STOP!'s bar.
	'writing.letterIs': 'The letter is',
	'writing.hint': '{letter}…',
	'writing.wrong': 'Doesn’t start with {letter}',
	'writing.article': 'Only the article starts with {letter}: it goes to a vote',
	'writing.filled': '{filled}/{total}',
	'writing.basta': 'STOP!',
	'writing.leftOne': '1 to go',
	'writing.leftMany': '{count} to go',
	'writing.off': 'No STOP: the clock ends the round',
	// As the writing closes: who called STOP!, or the time, and how the last save went.
	'closing.bastaBy': 'STOP! Called by {name}',
	'closing.timeUp': 'Time’s up!',
	'closing.sending': 'Sending your answers…',
	'closing.sent': 'Answers sent',
	'closing.late': 'Your last changes didn’t make it in time',
	'closing.unsure': 'Your answers may not have gone through',

	// Why the room didn't take one of the game's actions, by the game's own codes: game-kit says
	// those every game says alike.
	'refused.wrongPhase': 'That can’t be done now.',
	'refused.tooLate': 'Too late: time ran out.',
	'refused.badCategory': 'Write a category of {min} to {max} characters, no links.',
	'refused.blockedWord': 'That word isn’t allowed. Try another one.',
	'refused.bastaIncomplete': 'Some categories are still missing or don’t start with the letter.',
	'refused.bastaOff': 'Nobody can call STOP! in this game.',
	'refused.tooEarly': 'Wait for the letter first.',
	'refused.answerTooLong': 'One of your answers is too long.',

	// Before round 1, each player writes a category, and one of them is drawn.
	'category.help':
		'Write a category for everyone to play. Nobody will know it was yours until the end.',
	'category.hint': 'E.g. A Simpsons character',
	'category.send': 'Done',
	'category.change': 'Change',
	'category.yours': 'Your category: {name}',
	'category.progress': 'Done: {done} of {total}',
	'draw.help': 'One of your categories is played.',
	'draw.played': 'Playing “{name}”',

	// The review, one category at a time: its place among those voted, a card per answer with what
	// it's worth, who wrote it and who objects, and the answers that weren't voted.
	'review.progress': '{position}/{count}',
	'review.tap': 'Tap an answer if you think it doesn’t count',
	'review.worth': '+{points}',
	'review.rejected': 'Rejected',
	'review.article': 'Starts with {letter} only because of «{article}»',
	'review.yourAnswer': 'Your answer',
	'review.objections': 'Objections: {names}',
	'review.toReject': '{against} of {need} to reject',
	'review.label': '{text}, by {authors}. {status}',
	'review.objecting': 'You objected to this answer',
	'review.notObjecting': 'Tap to object',
	'review.wrongLetter': 'Don’t start with {letter}: {answers}',
	'review.blocked': 'Rejected for words that aren’t allowed: {names}',
	'review.empty': 'No answer: {names}',
	// Done with the category under review, or with the round's result: people only.
	ready: 'Ready · {ready}/{total} ready',

	// The round's result: how the writing closed, the STOP! penalty, the answers nobody else gave,
	// the player's own round, with a word not allowed hidden and no answer as a dash, and Ready. Its
	// moment says who won the round, over how the writing closed.
	'result.basta': '{name} called STOP!',
	'result.time': 'Time ran out',
	'result.won': '{name} won the round',
	'result.penalty': 'Half or more of {name}’s answers were rejected: 0 points this round',
	'result.highlight': 'Only {name} answered {category}: {text}',
	'result.yours': 'Your round',
	'result.blocked': '•••',
	'result.none': '—',
	// Someone in the audience, whose seat fills a sheet each round it plays: what plays of it, and
	// what the audience doesn't do.
	'audience.help': 'You’re in the audience: in each category, what most of it wrote is played.',
	'audience.noCategory': 'Waiting: the audience writes no category.',
	'audience.noObjection': 'Waiting: the audience doesn’t object, only the players do.',
	'audience.round': 'The audience’s round',
	// The game's end: who won, how a tie broke, and who wrote each category, now told.
	'over.wins': '{names} wins!',
	'over.win': '{names} win!',
	'over.tiebreakUnique': 'Tiebreak: more unique answers',
	'over.tiebreakShared': 'Shared victory',
	'over.categoriesBy': 'Who wrote each category',
	'over.writtenBy': '{category} · {name}',
	// Names in a sentence: "Ana, Beto and Caro".
	and: 'and',

	// The lobby: the gamer categories outside the pace, and the advanced options, which the pace sets.
	'lobby.gamer': 'Gamer categories',
	'lobby.gamerHint': 'Video games and anime among the drawn categories',
	'lobby.pickGame': 'Pick a game',
	'option.categories': 'Categories',
	'option.players': 'Players’ own',
	'option.classic': 'Classic',
	'option.random': 'Random',
	'option.chosen': 'Pick',
	'option.count': 'How many (fewer with 5 or more players)',
	'option.changeEachRound': 'New ones every round',
	'option.picked': '{count} categories ({min} to {max})',
	'option.customHint': 'Add your own category',
	'option.add': 'Add',
	'option.remove': 'Remove {name}',
	'option.customBad': 'Write a category of {min} to {max} characters, no links.',
	'option.customTaken': 'Try another category',
	'option.customFull': 'There’s room for {max} categories at most',
	'option.customMost': 'Up to {max} categories of your own',
	'option.rounds': 'Rounds',
	'option.letters': 'Letters',
	'option.lettersClassic': 'Classic',
	'option.lettersEasy': 'Easy',
	'option.lettersAll': 'All',
	'option.writeTime': 'Writing time',
	'option.seconds': '{seconds} s',
	'option.basta': 'Who can call STOP!',
	'option.bastaFull': 'All filled',
	'option.bastaAllButOne': 'All but 1',
	'option.bastaOff': 'Nobody',
	'option.responsibleBasta': 'Responsible STOP',
	'option.responsibleBastaHint':
		'If half or more of the caller’s answers are rejected, they score 0 that round',
	'option.bonus': '20-point bonus',
	'option.bonusHint': 'The only one to answer a category scores 20 instead of 10',
	'option.timers': 'Timers',
	'option.timersNormal': 'Normal',
	'option.timersHalf': '×1,5',
	'option.timersDouble': '×2',

	// The deck's categories, in the player's language whatever language the room's words are in.
	...deck,
} as const;
