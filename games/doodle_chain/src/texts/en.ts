// Garabato en cadena's English texts. Their keys are every key the game has, and a {name} in a text
// is a parameter. Nothing here copies a server's limit: a rule the API documents comes in as a
// parameter, and a refusal says what it didn't take.
export const en = {
	// The header over every phase: the phase's title, which turn or album, and points. A round of the
	// Zapping reveals each album as one card, around its drawing.
	'phase.write': 'Write a phrase',
	'phase.draw': 'Draw it',
	'phase.describe': 'What is it?',
	'phase.reveal': 'The albums',
	'phase.game_over': 'Game over',
	'count.turn': 'Turn {n}/{total}',
	'count.album': 'Album {n}/{total}',
	'zapping.reveal': 'The drawings',
	'count.drawing': 'Drawing {n}/{total}',
	points: '{count} pts',
	// The game in a line, as it starts and in its lobby, its rules in three, behind the "?", and the
	// credit for the bots' doodles under them.
	startLine: 'Write, draw, guess: see what your phrase turns into!',
	description:
		'Everyone writes a phrase, and it goes around: one draws it, the next describes the drawing, each seeing only the step before. Rescue the words to score, and laugh at how it ends.',
	rule1:
		'Write a phrase. It passes on: the next player draws it, the one after describes the drawing, and so on.',
	rule2:
		'You only see the step before yours. A description that rescues the phrase’s words scores for you, and for whoever drew it unless a bot did.',
	rule3:
		'At the end, every album is shown step by step. Give an “I love it” to your favorite of each.',
	credit: 'Bots’ doodles: Quick, Draw! by Google, CC BY 4.0, adapted.',
	// A round of the Zapping's rules where they differ: nobody writes, and each album is one card.
	'zapping.rule1':
		'Draw the phrase you get. Then describe someone else’s drawing, without seeing its phrase.',
	'zapping.rule3':
		'At the end, each drawing shows with its phrase and its description. Give an “I love it” to your favorite of each.',
	// A phase this version of the app can't draw, as a newer server's.
	unknown: 'This part of the game doesn’t show in this version of the app. It goes on anyway.',
	// One with no seat in the game, and someone in the audience, while everyone works.
	watching: 'You’re watching: you play the next game.',
	'audience.turn': 'The audience watches: the albums are shown at the end.',

	// Every turn: "Done", then "Change" for a work that's in, how many are done, and the clock.
	'turn.done': 'Done',
	'turn.change': 'Change',
	'turn.delivered': 'It’s in! You can still change it while there’s time.',
	'turn.over': 'Time’s up!',
	'turn.progress': '{ready}/{total} done',
	'turn.hurry': 'More than half are done: the clock speeds up!',

	// The writing: what to write, the field, and an idea from the deck to take.
	'write.help': 'Write a phrase for someone to draw.',
	'write.hint': 'a cat riding a bicycle…',
	'write.ideas': 'Out of ideas? Tap this one:',
	'write.another': 'Another phrase ({count} left)',
	'write.anotherOne': 'Another phrase (1 left)',
	'write.noMore': 'No more phrases',

	// The drawing: the phrase to draw, or in streamer mode that it's in the secret card, and a full
	// drawing.
	'draw.help': 'Draw this:',
	'draw.inCard': 'The phrase to draw is in your secret card',
	'draw.card': 'Draw',
	'draw.full': 'The drawing is full. Undo a stroke to keep drawing.',
	'draw.fullFills': 'No more fills fit. Undo one to fill again.',

	// The description: the drawing before, as it comes, and the field.
	'describe.help': 'Describe this drawing. You don’t see the phrase: guess it!',
	'describe.hint': 'what do you see?…',
	'describe.drawing': 'The drawing to describe',
	'describe.loading': 'Bringing the drawing…',
	'describe.missing': 'The drawing didn’t come. Describe what you imagine!',
	'describe.blank': 'Nothing was drawn. Make something up!',

	// The reveal: whose album, each step with who made it, or in a round of the Zapping, the phrase
	// from the deck, which nobody wrote, the words rescued and their points, to whoever described
	// alone where a bot drew, the "I love it" and the host's "Next".
	'reveal.whose': '{name}’s album',
	'reveal.phrase': 'The phrase',
	'reveal.wrote': '{name} wrote',
	'reveal.drew': '{name} drew',
	'reveal.saw': '{name} saw',
	'reveal.game': 'The game',
	'reveal.filled': 'out of time',
	'reveal.blank': 'Nothing was drawn',
	'reveal.drawing': 'Drawing by {name}',
	'reveal.rescued': '+{points} pts for {drew} and {saw}',
	'reveal.rescuedBy': '+{points} pts for {saw}',
	'reveal.like': 'I love it',
	'reveal.likeOf': 'I love it: {step}',
	'reveal.likes': '{count} love it',
	'reveal.next': 'Next',
	'reveal.loading': 'Bringing the drawing…',

	// A drawing that shouldn't be on the table: the player's report of it and the host's hiding of
	// it, each named by its step, what each asks first, and what shows in its place once it's gone.
	'reveal.reportOf': 'Report drawing: {step}',
	'reveal.hideOf': 'Hide drawing: {step}',
	'reveal.reported': 'You reported this drawing',
	'reveal.hidden': 'The host hid this drawing',
	'report.ask': 'Report this drawing?',
	'report.means': 'You’ll stop seeing it, and a person will review it.',
	'report.yes': 'Report',
	'hide.ask': 'Hide this drawing for everyone?',
	'hide.means': 'Nobody will see it again this game. The points don’t change.',
	'hide.yes': 'Hide',

	// The game's end.
	'over.wins': '{names} wins!',
	'over.win': '{names} win!',
	'over.nobody': 'Nobody scored this time',
	and: 'and',

	// Why the room didn't take something.
	'refused.badText': 'Write between {min} and {max} characters, with letters.',
	'refused.blockedWord': 'That has a word the game doesn’t take. Try other words.',
	'refused.badDrawing': 'The drawing didn’t go through. Try “Done” again.',
	'refused.noIdeasLeft': 'No more phrases this game: write your own.',
	'refused.ownStep': 'Not your own: give it to someone else’s step.',
	'refused.badStep': 'That step doesn’t take an “I love it”: pick a person’s step.',
	'refused.badTarget':
		'Only another person’s drawing that’s still shown can be reported. To report its author, find them in the room.',

	// The lobby: the game to pick, and the time.
	'lobby.pickGame': 'Pick a game',
	'option.time': 'Time',
	'option.time.1': 'Normal',
	'option.time.1.5': 'Relaxed',
	'option.time.2': 'No rush',
} as const;
