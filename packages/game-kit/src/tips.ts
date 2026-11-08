// The first-time tips a game shows over a control, each once on this device: the game's memory
// says which ones the player has seen.
import type { GameMemory } from './memory';

/** The memory's key for a tip. */
const keyOf = (tip: string): string => `tip.${tip}`;

/**
 * Takes the tip `tip` for showing: true the first time on this device, which it remembers, and false
 * from then on. Where the device keeps nothing, every screen shows it once.
 */
export function takeTip(memory: GameMemory, tip: string): boolean {
	if (memory.get(keyOf(tip)) !== undefined) return false;
	memory.set(keyOf(tip), 'seen');
	return true;
}
