// The Impostor's English texts. Their keys are every key the game has, and a {name} in a text is a
// parameter. Nothing here copies a server's limit: a refusal says what it didn't take.
export const en = {
	// The bar over every phase.
	'bar.round': 'Round {round} of {total}',
	'bar.secondsLeft': '{seconds} seconds left',
	'bar.reconnecting': 'Reconnecting… What you tap waits until the room is back.',
	'bar.watching': 'You’re watching this round. You’ll get a seat at the next one.',
	// A phase this version of the app can't draw, as a newer server's.
	unknown: 'This part of the game doesn’t show in this version of the app. It goes on anyway.',

	// Who's who, when a view names someone who isn't at the table.
	'name.you': '{name} (you)',
	'name.audience': 'The audience',
	'name.gone': 'Someone who left',
	'tag.away': 'away',

	// The player's own card: their word, or that they're the impostor. Hidden until tapped where the
	// options say so, so that nobody beside them reads it.
	'card.title': 'Your card',
	'card.show': 'Show your card',
	'card.hide': 'Hide your card',
	'card.word': 'Your word',
	'card.civilianHint': 'Give clues that show you know it, without giving it away.',
	'card.impostor': 'You’re the impostor!',
	'card.impostorHint': 'You don’t know the word. Blend in with clues that fit the category.',
	'card.category': 'Category: {category}',
	'card.waiting': 'Getting your card…',

	// The role's reveal, at the start of each round.
	'reveal.gotIt': 'Got it',
	'reveal.seen': 'Waiting for the others to see theirs.',
	'reveal.count': 'Seen: {seen} of {total}',
	'reveal.watching': 'The players are looking at their cards.',

	// The clues, one turn each, in order.
	'clues.title': 'Clues',
	'clues.yourTurn': 'Your turn: give a clue',
	'clues.theirTurn': '{name}’s turn',
	'clues.lap': 'Lap {lap} of {laps}',
	'clues.field': 'Your clue',
	'clues.hint': 'A short clue, just a word or a few.',
	'clues.send': 'Send',
	'clues.sending': 'Sending…',
	'clues.writing': 'writing…',
	'clues.later': 'waits',
	'clues.missedTimeout': 'ran out of time',
	'clues.missedHost': 'skipped by the host',
	'clues.missedAway': 'was away',
	'clues.skip': 'Skip this turn',
	'clues.skipAsk': 'Skip {name}’s turn? It gives no clue.',

	// The discussion, when the options have one.
	'discussion.title': 'Who’s the impostor? Talk it over.',
	'discussion.hint': 'Point at who you suspect. Tap them again to stop.',
	'discussion.suspectedBy': 'Suspected by {names}',
	'discussion.ready': 'Ready to vote',
	'discussion.isReady': 'You’re ready. The vote opens when everyone is, or when time runs out.',
	'discussion.count': 'Ready: {ready} of {total}',
	'discussion.startVote': 'Start the vote now',
	'discussion.startVoteAsk': 'Start the vote for everyone now?',

	// The vote, and the runoff among the tied.
	'vote.title': 'Vote: who’s the impostor?',
	'vote.runoffTitle': 'A tie! Vote again, among the tied.',
	'vote.hint': 'You can change your vote until time runs out.',
	'vote.yours': 'Your vote',
	'vote.voted': 'voted',
	'vote.count': 'Voted: {voted} of {total}',
	'vote.watching': 'The players are voting.',

	// The vote's result.
	'result.title': 'The votes',
	'result.accused': 'Most votes: {name}',
	'result.impostor': '{name} was the impostor!',
	'result.innocent': '{name} wasn’t the impostor.',
	'result.tie': 'A tie between {names}.',
	'result.noVotes': 'Nobody voted.',
	'result.votes': 'Votes: {votes}',
	'result.votedFor': '{voter} voted for {target}',

	// The caught impostor's last chance.
	'guess.yours': 'You were caught! Pick the word to win the round anyway.',
	'guess.theirs': '{name} was caught, and is picking the word…',
	'guess.attempts': 'Tries left: {attempts}',
	'guess.wrong': '{word}: not it',

	// The round's result.
	'round.wordWas': 'The word was',
	'round.impostorWas': 'The impostor was {name}',
	'round.escaped': 'The impostor got away!',
	'round.caughtGuessed': 'Caught, but the impostor picked the word!',
	'round.caught': 'The impostor was caught!',
	'round.aborted': 'The round was cut short, with no points.',
	'round.impostorLeft': 'The impostor left the game.',
	'round.notEnough': 'Too few players are left.',
	'round.guess': '{name} picked “{guess}”.',
	'round.points': 'Points this round',
	'round.noPoints': 'Nobody scored this round.',
	'round.plus': '+{points}',
	'round.next': 'Next round',
	'round.toPodium': 'To the podium',
	'round.waitNext': 'The next round starts soon.',
	'round.waitPodium': 'The podium comes next.',

	// The podium.
	'podium.title': 'Game over',
	'podium.winner': '{name} wins!',
	'podium.tie': 'A tie at the top!',
	'podium.notEnough': 'The game ended early: too few players were left.',
	'podium.points': '{points} points',
	'podium.finish': 'Finish',
	'podium.wait': 'Back to the table soon, to play again.',

	// The host's controls, asked first where they cut something short for everyone.
	'host.title': 'Host',
	'host.endGame': 'End the game',
	'host.endGameAsk': 'End the game for everyone now? No points are kept.',
	'ask.cancel': 'Cancel',

	// Why the room didn't take something, by its code.
	'refused.notInGame': 'You don’t have a seat in this game.',
	'refused.wrongPhase': 'That can’t be done now.',
	'refused.notHost': 'Only the host can do that.',
	'refused.notYourTurn': 'It’s not your turn anymore.',
	'refused.clueEmpty': 'Write a clue first.',
	'refused.clueTooLong': 'That clue is too long. Make it shorter.',
	'refused.blockedWord': 'That clue has a word that isn’t allowed.',
	'refused.clueRepeated': 'Someone already gave that clue this round.',
	'refused.clueContainsWord': 'Your clue can’t have the secret word in it.',
	'refused.selfTarget': 'You can’t point at yourself.',
	'refused.invalidTarget': 'That player can’t be picked.',
	'refused.rateLimited': 'Too fast. Wait a moment, then try again.',
	'refused.selfVote': 'You can’t vote for yourself.',
	'refused.notImpostor': 'Only the caught impostor picks the word.',
	'refused.invalidOption': 'That option isn’t there anymore.',
	'refused.noAttempts': 'No tries left.',
	'refused.alreadyTried': 'That one was tried already.',
	'refused.watching': 'You’re watching this round.',
	'refused.noGame': 'The game is over.',
	'refused.unexpected': 'Something went wrong.',
	// An action the room never answered, which may or may not have gone through.
	unanswered: 'The room didn’t answer, so it may not have gone through.',
	retry: 'Try again',
} as const;
