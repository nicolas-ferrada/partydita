// The first-time tips a game shows over a control, each once on this device: the game's memory
// says which ones the player has seen. None shows in the room's audience, as the production
// client's, nor counts there as seen, so that a player still gets it once they play.
import type { GameMemory } from './memory';

/** The memory's key for a tip. */
const keyOf = (tip: string): string => `tip.${tip}`;

/**
 * Takes the tip `tip` for showing: true the first time on this device, which it remembers, and false
 * from then on. Where the device keeps nothing, every screen shows it once. In the audience
 * (`ScreenRoom.inAudience`), false, and nothing is remembered.
 */
export function takeTip(
	memory: GameMemory,
	tip: string,
	room: { readonly inAudience: boolean },
): boolean {
	if (room.inAudience || memory.get(keyOf(tip)) !== undefined) return false;
	memory.set(keyOf(tip), 'seen');
	return true;
}
