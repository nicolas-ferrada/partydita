// Rate's English texts, the production client's own. Their keys are every key the game has, and a
// {name} in a text is a parameter. Nothing here copies a server's limit: a rule the API documents
// comes in as a parameter, and a refusal says what it didn't take.
export const en = {
	// The header over every phase: the phase's title, the round and the points.
	'phase.writing': 'Write your but',
	'phase.rating': 'How would you rate it?',
	'phase.reveal': 'The number',
	'phase.round_result': 'Round results',
	'phase.game_over': 'Game over',
	round: 'Round {round}/{total}',
	points: '{count} pts',
	// The game in a line, as it starts and in its lobby, and its rules in three, behind the "?".
	startLine: 'A secret number, one but: make the table guess it!',
	description:
		'Someone is a perfect 10, but… You get a secret number: write the but that brings them down to it, and guess everyone else’s.',
	rule1: 'A character comes up who’s “a perfect 10, but…”, and you get a secret number.',
	rule2: 'Write the “but” that brings them down to your number.',
	rule3: 'Guess their numbers: you score when right and when they get yours; most points wins.',
	// A phase this version of the app can't draw, as a newer server's.
	unknown: 'This part of the game doesn’t show in this version of the app. It goes on anyway.',
	// One who has no seat this round.
	watching: 'You’re watching: you play from the next round.',
	// Someone in the audience, whose seat has no number and writes no but, while everyone writes:
	// it guesses each but after.
	'audience.writing': 'Waiting: the audience doesn’t write, it only votes.',

	// The writing: the player's secret number, or in streamer mode that it's in the secret card, what
	// to write, the field and Send, their but as the room keeps it, an idea to take, and how many wrote
	// theirs.
	'writing.number': 'Your number',
	'writing.inCard': 'Your number is in your secret card',
	'writing.help':
		'Write the but that brings the 10 down to your number. If the table guesses it, you score too.',
	'writing.hint': 'the flaw that leaves them at your number…',
	'writing.send': 'Send',
	'writing.change': 'Change',
	'writing.yours': 'Your but: “{text}”',
	'writing.ideas': 'Out of ideas? Tap one:',
	'writing.anotherIdea': 'Another idea ({count} left)',
	'writing.anotherIdeaOne': 'Another idea (1 left)',
	'writing.noMoreIdeas': 'No more ideas',
	'writing.progress': '{ready} of {total} have written',
	// The first time the player writes, over the field: what to write for their number, never said in
	// streamer mode, an example, and what a guess's lowest number, its middle and its highest mean.
	'tip.write': 'Write a “but” that brings them down to {number}.',
	'tip.writeInCard': 'Write a “but” that brings them down to your number.',
	'tip.example': 'For a 9: “…but claps when the plane lands”',
	'tip.lowest': 'deal-breaker',
	'tip.middle': 'I’d think twice',
	'tip.highest': 'barely matters',

	// Which of the round's buts is on screen, in the rating and its reveal.
	butOf: 'But {n} of {total}',
	// The rating: the guess's points, the author's own but, with their number or in streamer mode
	// where it is, and how many guessed.
	'rating.help': 'What was their number? Exact: +{exact} · 1 off: +{oneAway} · 2 off: +{twoAway}',
	'rating.own': 'It’s your but (your number: {number}): let’s see if they read you…',
	'rating.ownInCard':
		'It’s your but (your number is in your secret card): let’s see if they read you…',
	'rating.count': '{guessed} of {guessers} have guessed',
	// One who wrote their but, and one who guessed the but on screen, as a screen reader hears their
	// chip in the table's row.
	'table.wrote': 'wrote theirs',
	'table.guessed': 'guessed',
	// A but's reveal: its number, what the table said, who wrote it, and everyone's guess, the
	// player's own as "you".
	'reveal.wasA': 'It was a',
	'reveal.average': 'The table said {average} on average',
	'reveal.nobody': 'Nobody guessed',
	'reveal.writtenBy': 'Written by {name}',
	you: 'you',

	// Why the room didn't take one of the game's actions, by the game's own codes: game-kit says
	// those every game says alike.
	'refused.badBut': 'Write {min} to {max} characters, no links.',
	'refused.noNumbers': 'No numbers: they have to guess it from the but.',
	'refused.blockedWord': 'That word isn’t allowed. Try another one.',
	'refused.noIdeasLeft': 'No ideas left this round.',
	'refused.ownBut': 'It’s your but: you can’t guess it.',

	// The round's result: its highlights, each a but with its author and what it was, and Ready,
	// with how many are.
	'result.clear': 'The clearest clue',
	'result.missed': 'Lost in translation',
	'result.quote': '“{text}” · {name}',
	'result.clearDetail': 'it was a {target} · +{points} for its author',
	'result.missedDetail': 'it was a {target} · the table said {average}',
	'result.ready': 'Ready · {ready}/{total}',
	// The game's end: who won, one or many, joined as a sentence joins them, or that nobody scored.
	'over.wins': '{names} wins!',
	'over.win': '{names} win!',
	'over.nobody': 'Nobody scored this time',
	and: 'and',

	// The lobby: the advanced options, which the pace sets too.
	'lobby.pickGame': 'Pick a game',
	'option.rounds': 'Rounds',
	'option.writeSec': 'Time to write',
	'option.rateSec': 'Time to guess',
	'option.seconds': '{seconds} s',
} as const;
