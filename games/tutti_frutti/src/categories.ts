// Whose a round's category is, as its id says: the deck's, or one the host or a player wrote, which
// stands out in sky.

/** One of the host's own categories (`custom_<n>`), or one a player wrote (`player_<n>`). */
export function ownCategory(id: string): boolean {
	return id.startsWith('player_') || id.startsWith('custom_');
}
