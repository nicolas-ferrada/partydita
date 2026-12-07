// The Impostor's English texts, the production client's own. Their keys are every key the game has,
// and a {name} in a text is a parameter. Nothing here copies a server's limit: a game rule the API
// documents comes in as a parameter, and a refusal says what it didn't take.
import { CATEGORY_NAMES } from '@partydita/game-kit';

export const en = {
	// The header over every phase: the phase's title and the round.
	'phase.role_reveal': 'Your role',
	'phase.clues': 'Clues',
	'phase.discussion': 'Discussion',
	'phase.vote': 'Vote',
	'phase.runoff': 'Runoff',
	'phase.vote_result': 'Result',
	'phase.impostor_guess': 'Last chance',
	'phase.round_result': 'Round over',
	'phase.game_over': 'Game over',
	round: 'Round {round}/{total}',
	// The game in a line, as it starts and in its lobby, and its rules in three, behind the "?".
	startLine: 'One of you does not know the word: find them!',
	description: 'One of you doesn’t know the word. Find them!',
	rule1: 'Everyone gets the same secret word, except the impostor.',
	rule2: 'Taking turns, give a short clue without saying the word.',
	rule3: 'Vote for the impostor: catch them and you score, or they do; most points wins.',
	// A phase this version of the app can't draw, as a newer server's.
	unknown: 'This part of the game doesn’t show in this version of the app. It goes on anyway.',

	// Who's who, when a view names someone who isn't at the table, and a list of names.
	and: 'and',
	// One who has no seat this round.
	watching: 'You’re watching this round. You’ll play from the next one.',
	// A turn that gave no clue.
	noClue: 'no clue',

	// The player's own card: their word, or that they're the impostor. Hidden until tapped where the
	// options say so, so that nobody beside them reads it. In streamer mode, it's in the secret card,
	// and its place says so, the same for either role.
	'card.tapToSee': 'Tap to see your word',
	'card.tapToHide': 'Tap to hide',
	'card.word': 'Your word',
	'card.civilianHint': 'Give a clue without saying the word.',
	'card.impostor': 'You are the impostor',
	'card.impostorHint': 'You don’t know the word. Listen to the clues and blend in.',
	'card.category': 'Category: {name}',
	'card.inSecret': 'Your word is in your secret card',

	// The role's reveal, at the start of each round.
	'reveal.gotIt': 'Got it',
	'reveal.ready': '{ready}/{total} ready',

	// The clues, one turn each, in order.
	'clues.lap': 'Lap {lap}/{laps}',
	'clues.yourTurn': 'Your turn! Give a clue',
	'clues.field': 'Up to {words} words',
	'clues.autoSend': 'It’s sent by itself when your time runs out',
	'clues.send': 'Send',
	'clues.theirTurn': '{name}’s turn',
	'clues.skip': 'Skip turn',
	// On a computer's card of a player with no clue to show yet: it's their turn, or theirs is to come.
	'clues.writing': 'Writing…',
	'clues.waiting': 'Waiting for their turn',
	'tip.clue': 'Give a clue without saying the word. Impostor? Improvise.',

	// The discussion, when the options have one.
	'discussion.startsIn': 'Voting starts in',
	'discussion.who': 'Who is the impostor? Tap someone to point at them',
	'discussion.suspicion': '1 suspicion',
	'discussion.suspicions': '{count} suspicions',
	'discussion.ready': 'Ready to vote · {ready}/{total} ready',
	'discussion.voteNow': 'Vote now',

	// The vote, and the runoff among the tied.
	'vote.title': 'Who is the impostor?',
	'vote.runoff': 'Runoff between {names}',
	'vote.count': '{voted}/{total} voted',
	'vote.changeable': 'You can change your vote until time runs out',
	// What a computer's card of a player who voted says to screen readers, by its check.
	'vote.voted': 'voted',
	'tip.vote': 'Vote for whoever doesn’t seem to know the word.',

	// The vote's result: who got the most votes, and after a moment, whether they were the impostor.
	'result.accused': '{name} got the most votes…',
	'result.tie': 'It’s a tie!',
	'result.noVotes': 'Nobody voted',
	'result.impostor': 'They were the impostor!',
	'result.innocent': 'They were innocent',
	'result.votedFor': '{voter} voted for {target}',

	// The caught impostor's last chance.
	'guess.yours': 'You got caught! Guess the word to save a point',
	'guess.theirs': '{name} is guessing the word…',
	'guess.oneTry': '1 try left',
	'guess.tries': '{count} tries left',

	// Someone in the audience, whose seat plays as a detective: with no word, it waits through the
	// role's reveal, the clues and the discussion, then votes, and guesses the word with the caught
	// impostor.
	'audience.detective': 'Waiting: the audience gives no clue, it only votes.',
	'audience.guess': 'What’s the word? The audience guesses too.',

	// The round's result.
	'round.escaped': 'The impostor got away!',
	'round.caughtGuessed': 'Caught, but they guessed the word',
	'round.caught': 'Caught, and they ran out of time to guess',
	'round.caughtMissed': 'Caught, and they guessed wrong: “{guess}”',
	'round.aborted': 'Round cancelled: the impostor left',
	'round.abortedFew': 'Round cancelled: too few players left',
	'round.wordWas': 'The word was',
	'round.impostorWas': 'The impostor was {name}',
	'round.next': 'Next round',
	// As a round of a match, where the host's press leads to the match's results: Trivia's and
	// Dilemma's word for what follows their last question or dilemma.
	'round.results': 'Results',

	// The game's end.
	'over.won': '{names} won!',
	'over.wonMany': '{names} won!',

	// Why the room didn't take something, by the game's own codes: game-kit says those every game
	// says alike.
	'refused.notYourTurn': 'It’s not your turn.',
	'refused.clueEmpty': 'Type a clue.',
	'refused.clueTooLong': 'Too long: {words} words at most.',
	'refused.blockedWord': 'That word isn’t allowed. Try another clue.',
	'refused.clueRepeated': 'Someone already said that.',
	'refused.clueContainsWord': 'You can’t say the word.',
	'refused.selfTarget': 'You can’t point at yourself.',
	'refused.invalidTarget': 'That player can’t be picked.',
	'refused.selfVote': 'You can’t vote for yourself.',
	'refused.notImpostor': 'Only the caught impostor picks the word.',
	'refused.invalidOption': 'That option isn’t there anymore.',
	'refused.noAttempts': 'No tries left.',
	'refused.alreadyTried': 'That one was tried already.',

	// The lobby: the options outside the pace, and the advanced ones, which the pace sets too.
	'lobby.wordsFrom': 'Words from',
	'lobby.gamer': 'Gamer categories',
	'lobby.gamerHint': 'Video games, anime and single-game decks in the Mix',
	'lobby.pickGame': 'Pick a game',
	'option.category': 'Category',
	'option.rounds': 'Rounds',
	// Under the automatic rounds, which show as the count they play: what a table of `players` plays.
	'option.autoRounds': 'With {players} players, {rounds} are played',
	'option.discussion': 'Discussion',
	'option.noDiscussion': 'None',
	'option.vote': 'Vote',
	'option.timers': 'Timers',
	'option.timersNormal': 'Normal',
	'option.timersHalf': '×1,5',
	'option.timersDouble': '×2',
	'option.seconds': '{seconds} s',

	// The categories, in the player's language whatever language the room's words are in: the mix,
	// then each word category by game-kit's name for it.
	'category.mix': 'Mix (a random one each round)',
	...CATEGORY_NAMES.en,
	// Where the words are from, by the room's language: no regional word forms first, then each
	// region by its country.
	'region.neutralEs': 'Neutral',
	'region.neutralEn': 'US',
	'region.neutralPt': 'Brazil',
	'region.ar': 'Argentina',
	'region.cl': 'Chile',
	'region.co': 'Colombia',
	'region.mx': 'Mexico',
	'region.pe': 'Peru',
	'region.es': 'Spain',
	'region.uk': 'UK',
	'region.other': 'Another region',
} as const;
