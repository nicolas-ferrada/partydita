// ¡Cambio!'s English texts. Their keys are every key the game has, and a {name} in a text is a
// parameter. Each microgame is read from its picture and one verb: nothing else on its screen needs
// reading. Every number on screen is the view's.
export const en = {
	// The header: which block, or the one more microgame for those who fell together, its speed,
	// and the game's end.
	'title.block': 'Block {block}',
	'title.otra': 'One more!',
	'title.over': 'Game over',
	speed: '×{speed}',
	// A list of names.
	and: 'and',
	// The game in a line, as it starts and in its lobby, and its rules in three, behind the "?".
	startLine: 'One button, faster and faster!',
	description: 'One-button microgames, one after another, faster and faster. Keep your hearts!',
	rule1: 'Each microgame says one word: do it by tapping at the right moment.',
	rule2:
		'Miss, or fall short of the goal, and you lose a heart but keep playing; past the goal, every extra is a point. Every four microgames it gets faster.',
	rule3:
		'With 3 or more, the last one standing wins. With 2, you share the hearts and chase your record.',
	// As a round of the Zapping, the rules' last two in their place: no hearts, all play it all.
	'zapping.rule2':
		'Each microgame you make without a miss counts; past its goal, every extra is a point that breaks ties.',
	'zapping.rule3': 'No hearts in this round: everyone plays every microgame.',
	// Under Start in the lobby, while another game is picked.
	'lobby.pickGame': 'Pick a game',
	// Each microgame's one word, its order.
	'verb.infla': 'Stop!',
	'verb.cuerda': 'Jump!',
	'verb.carril': 'Dodge!',
	'verb.apila': 'Drop!',
	'verb.puente': 'Cross!',
	'verb.salto': 'Leap!',
	'verb.tronco': 'Throw!',
	// How it's played, as a screen reader says the finger that taps under it.
	tap: 'Tap',
	// The stage, for screen readers: the whole of it is the one button.
	stage: 'The game: press anywhere on it, or Space',
	watchStage: 'The game, as you watch it',
	// How a microgame ended, as a screen reader hears it: the stage draws it.
	passed: 'Made it!',
	failed: 'Missed!',
	// The goal met while the microgame goes on, as a screen reader hears it: the goal's mark shows it.
	goal: 'Made it! Keep going for points',
	// A miss while the microgame goes on, as a screen reader hears it: before the goal, which costs the
	// microgame, the stage drawing what it cost; and past it, which costs nothing.
	missed: 'Missed! Keep playing',
	kept: 'Missed, but you’d already made it!',
	// Points past a microgame's goal, drawn by its mark and by each face, flying into their total, and
	// each one's as a screen reader hears them, with their total in the match.
	extra: '+{count}',
	'extra.of': '{name}: {count} extra, {total} in all',
	// How each other player's went, as a screen that watches shows it over their face.
	'mark.passed': '{name} made it',
	'mark.failed': '{name} missed',
	// As a block comes: the countdown's words, and what changed.
	'news.start': 'Get ready!',
	'news.faster': 'Faster!',
	'news.harder': 'Harder!',
	'news.sudden': 'Sudden death!',
	'news.otra': 'One more!',
	'news.ready': 'Get ready',
	// As a round of the Zapping, before its one block: how many microgames it has.
	'zapping.one': 'One microgame: make it!',
	'zapping.many': '{count} microgames: make them all!',
	// Who fell in the block before.
	'fell.one': '{names} is out',
	'fell.many': '{names} are out',
	// With 2: the pair's record tonight, before the game and at its end.
	record: 'Record: {record}',
	newRecord: 'New record!',
	// Whoever doesn't play the block: out, with no seat, or in the audience; and past its end.
	out: 'You’re out: watch the rest!',
	watching: 'You’re watching this game',
	waiting: 'Waiting for the others…',
	// Before the server's clock is known, which the block is played on.
	syncing: 'Syncing with the room…',
	// What this version of the app can't play, as a newer server's.
	outdated: 'This version of the app plays other rules. Reload the page to update it.',
	unsupported:
		'This block has a microgame this version of the app doesn’t have. Reload the page to update it.',
	unknown: 'This part of the game doesn’t show in this version of the app. It goes on anyway.',
	// The strip of hearts, as a screen reader says it.
	'hearts.of': '{name}: {hearts} of {max} hearts',
	'hearts.out': '{name}: out',
	'hearts.pair': 'The pair’s hearts: {hearts} of {max}',
	// As a round of the Zapping, which has no hearts, each one's tally in its place, as a screen reader
	// says it.
	'tally.of': '{name}: {made} of {count} made',
	// With 2, the pair's score beside their hearts, as a screen reader says it.
	'pair.score': 'The pair’s score: {score}',
	// Each one's points in the match, on their face, as a screen reader says them.
	'total.of': '{name}’s points: {count}',
	// The game's end: how far each one got, who won, or how far the pair got.
	reached: 'Got to {count}',
	'over.wins': '{names} wins!',
	'over.win': '{names} win!',
	'over.nobody': 'Nobody made it',
	'over.together': 'Together: {count}',
} as const;
