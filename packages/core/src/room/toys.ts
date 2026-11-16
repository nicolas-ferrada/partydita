// The plaza's toys as the room has them, which a plaza drawn at any time places as the others see
// them: the piñata, and the ball's last kick, from a member's `welcome`, then as each moment that
// moves them comes.
import type { ServerMessage, Toys } from '@partydita/protocol';

/**
 * The toys after `message`: a `welcome` brings them whole, or none, as the audience's; a kick is the
 * ball's last, from `serverNow`, the server's clock as it came; a hit is the piñata's count as the
 * room has it; and a break leaves it broken, all its hits taken, until the next one hangs, whole, at
 * its `next`. None before a `welcome` brought them: nothing else makes them up.
 */
export function toysAfter(
	toys: Toys | null,
	message: ServerMessage,
	serverNow: number | null,
): Toys | null {
	if (message.t === 'welcome') return message.toys ?? null;
	if (message.t !== 'plaza' || toys === null) return toys;
	switch (message.kind) {
		case 'kick': {
			if (serverNow === null) return toys;
			const { ball, dir, power } = message;
			return { ...toys, kick: { ball, dir, power, at: serverNow } };
		}
		case 'hit':
			return { ...toys, pinata: { hits: message.hits, of: message.of } };
		case 'break': {
			const { of } = toys.pinata;
			return { ...toys, pinata: { hits: of, of, next: message.next } };
		}
		default:
			return toys;
	}
}
