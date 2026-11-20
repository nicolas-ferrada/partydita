// Hidden Word's English texts, the production client's own. Their keys are every key the game has,
// and a {name} in a text is a parameter. Nothing here copies a server's limit: a game rule the API
// documents comes in as a parameter, and a refusal says what it didn't take.
export const en = {
	// The header over every phase: whose turn it is, or the phase's title, and the word's number.
	'phase.yourTurn': 'Your turn!',
	'phase.turnOf': '{name}’s turn',
	'phase.word_result': 'The word',
	'phase.game_over': 'Game over',
	wordOf: 'Word {round}/{total}',
	// Points as the game words them: in the header's chip, everyone's points and the rankings.
	points: '{count} pts',
	// The player in the turn order, and a list of names.
	you: 'you',
	and: 'and',
	// The game in a line, as it starts and in its lobby, and its rules in three, behind the "?".
	startLine: 'Letter by letter, taking turns: don’t pop the balloon!',
	description:
		'Guess the word letter by letter, taking turns. Every mistake inflates the balloon: don’t let it pop!',
	rule1: 'Guess the hidden word: the category is the clue.',
	rule2: 'On your turn, ask for a letter or risk the word; each miss inflates the balloon.',
	rule3: 'Letters and the right word score points, and most points wins.',
	// A phase this version of the app can't draw, as a newer server's or the game's earlier rules.
	unknown: 'This part of the game doesn’t show in this version of the app. It goes on anyway.',
	// One who has no seat this word.
	watching: 'You’re watching: you play from the next word.',

	// A turn: what a move scores, the balloon, the last move and the words already risked.
	'turn.help':
		'Ask for a letter (+{letter} per tile) or risk the word (+{guess} per tile still hidden)',
	'turn.helpShort': 'Ask for a letter or risk the word',
	// The call as the turn becomes the player's, in the middle of the board: the word's first move, any
	// other, and to someone in the audience, on its seat's turn.
	'call.start': 'You start!',
	'call.turn': 'Your turn!',
	'call.vote': 'Vote a letter!',
	balloon: '{misses} of {max} mistakes',
	'last.letterOne': '{name} asked for {letter}: there’s one!',
	'last.letterMany': '{name} asked for {letter}: there are {count}!',
	'last.letterNone': '{name} asked for {letter}: not there',
	'last.guess': '{name} risked “{text}”: nope',
	'last.timeout': '{name} ran out of time',
	tried: 'Already said: {words}',
	triedWord: '“{text}”',
	// Risking the whole word, typed into the board's hidden tiles.
	'guess.open': 'Risk the word',
	'guess.ready': 'Ready: send it',
	'guess.leftOne': '1 letter to go',
	'guess.left': '{count} letters to go',
	'guess.erase': 'Delete',
	'guess.send': 'Send',
	'guess.cancel': 'Cancel',
	// The audience's turn, to someone in it: a letter each, and the most voted is asked for.
	'audience.turn': 'The audience’s turn: vote a letter. The most voted one is asked for.',
	'audience.voted': 'You voted for {letter}. The most voted one is asked for.',

	// The word's result.
	'result.guessed': '{name} guessed it!',
	'result.completed': '{name} finished it!',
	'result.popped': 'The balloon popped!',
	'result.ready': 'Ready · {ready}/{total}',

	// The game's end.
	'over.wins': '{names} wins!',
	'over.win': '{names} win!',
	'over.nobody': 'Nobody scored this time',
	'over.words': 'The words',
	'over.wordBy': '{word} · {name}',

	// Why the room didn't take something, by the game's own codes: game-kit says those every game
	// says alike.
	'refused.length': 'It has {count} letters',
	'refused.lengthOne': 'It has 1 letter',
	'refused.badGuess': 'Write the word, letters only.',
	'refused.blockedWord': 'That word isn’t allowed. Try another one.',

	// The lobby: the advanced options, which the pace sets too.
	'lobby.pickGame': 'Pick a game',
	'option.words': 'Words',
	'option.turnSec': 'Time per turn',
	'option.auto': 'Auto',
	'option.seconds': '{seconds} s',
} as const;
