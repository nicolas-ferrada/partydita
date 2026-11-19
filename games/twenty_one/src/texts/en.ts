// 21's English texts, the production client's own for its duel, and one of the new client's in its
// voice. Their keys are every key the game has, and a {name} in a text is a parameter. Nothing here
// copies a server's limit or a number the views carry: each comes in as a parameter. Points are
// game-kit's own words ("1 point", "12 points"), as the production client's duel says them.
export const en = {
	// The header over every phase: the hand's number, or the game's end.
	handOf: 'Hand {n}/{total}',
	'phase.game_over': 'Game over',
	// A list of names.
	and: 'and',
	// The game in a line, as it starts and in its lobby, and its rules in three, behind the "?".
	startLine: 'Head to head: closest to 21 wins!',
	description:
		'Each hand you face a rival: the closest to 21 without going over wins. You see only the others’ first card.',
	rule1: 'Win the hand by getting closest to 21 without going over.',
	rule2: 'Hit for another card or stand. An ace is 1 or 11, face cards 10.',
	rule3: 'Winning or tying a hand scores a point, and most points wins.',
	// A phase this version of the app can't draw, as a newer server's.
	unknown: 'This part of the game doesn’t show in this version of the app. It goes on anyway.',
	// One who has no hand this deal.
	watching: 'You’re watching this hand: you play from the next one',

	// The player's table: whom they play against, or the goal; as every hand turns face up; and who
	// won there, with the winner's total, as each other table's line says it too. Between those who
	// play each other, "vs"; and the other tables' title.
	'table.title': 'Your table',
	'table.goal': 'The closest to 21 wins the hand',
	'table.against': 'Against {names}',
	'table.flipping': 'Let’s see the cards!',
	'table.wins': '{names} wins the hand with {total}',
	'table.tie': '{names} tie with {total}',
	'table.allBust': 'Everyone went over',
	'table.vs': 'vs',
	'table.others': 'Other tables',
	// Over the table, on the hand that counts double.
	double: 'Last hand: double points',

	// The player's hand: its total, a soft one as both, who sees what, the two actions, and its state
	// once done.
	'hand.title': 'Your hand',
	'hand.soft': '{low} / {high}',
	'hand.hint': 'The others only see your first card',
	'hand.hit': 'Hit',
	'hand.stand': 'Stand',
	'hand.waiting': '{state} · Waiting for the others…',

	// Someone in the audience, whose hand is the audience's seat's: its title, and their vote on each
	// of its decisions, before and once they voted, the choice in the buttons' words.
	'audience.hand': 'The audience’s hand',
	'audience.decide': 'Hit or stand: the most voted is played.',
	'audience.voted': 'You voted {choice}. The most voted is played.',

	// A hand's state while it's played: the player's own, and each row's.
	'state.thinking': 'Thinking…',
	'state.stood': 'Stood',
	'state.bust': 'Bust',
	'state.twentyOne': '21!',
	'state.natural': '21 on the deal!',

	// How the hand ended, once every hand turned: the player's own line, and each row's.
	'you.win': 'You won the hand!',
	'you.push': 'Push',
	'you.lose': 'You lost the hand',
	'you.bust': 'You went over',
	'outcome.win': 'Wins the hand',
	'outcome.push': 'Push',
	'outcome.lose': 'Loses',
	'outcome.bust': 'Bust',

	// The game's end: who won, how a tie at the top was settled, and how many hands each won or tied.
	'over.wonOne': '{names} won!',
	'over.wonMany': '{names} won!',
	'over.tiebreak': 'Tiebreak: more hands won',
	'over.shared': 'Shared victory',
	'over.handsWonOne': '1 hand won',
	'over.handsWon': '{count} hands won',

	// A row of cards as a screen reader hears it: each card by its rank and suit, those face down, and
	// the total once every card shows.
	'rank.A': 'Ace',
	'rank.J': 'Jack',
	'rank.Q': 'Queen',
	'rank.K': 'King',
	'suit.S': 'spades',
	'suit.H': 'hearts',
	'suit.D': 'diamonds',
	'suit.C': 'clubs',
	card: '{rank} of {suit}',
	'card.hidden': 'face-down card',
	'card.row': '{cards}: {total}',

	// Why the room didn't take something, by the game's own codes: game-kit says those every game
	// says alike.
	'refused.watching': 'You’re watching this hand.',

	// The lobby: the advanced options, which the pace sets too.
	'lobby.pickGame': 'Pick a game',
	'option.hands': 'Hands',
	'option.decideSec': 'Time to decide',
	'option.doubleLast': 'The last hand counts double',
} as const;
