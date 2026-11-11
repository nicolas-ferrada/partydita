// Which side of the secret card shows: the one the player last turned it to, kept on the device, the
// same for every game, so that a card turned up stays up into the next round, hand or game, and a
// reload. Nothing turns it but a press. It's face down until the player first turns it up.
import type { GameMemory } from './memory';

/** Where the device keeps the side, in game-kit's memory, the same for every game. */
export const SIDE_KEY = 'secretCard.side';

/** Whether the card is face up, as the player last left it. */
export function isUp(memory: GameMemory): boolean {
	return memory.get(SIDE_KEY) === 'up';
}

/** Keeps the side the player turned the card to. */
export function keepSide(memory: GameMemory, up: boolean): void {
	memory.set(SIDE_KEY, up ? 'up' : 'down');
}
