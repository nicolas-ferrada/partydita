// What the strip of games over a lobby is for the player at the table. In a room that isn't public,
// its host's, to pick the room's game from. A public room always plays the normal Zapping at its
// defaults, and nobody picks another game there: for anyone seated in it (`mayLead`), the strip
// is a catalog of the games, whose press offers to play one in their private room instead, and
// picks nothing here. Nobody else has the strip.
import { mayLead, type LeadRoom } from './mayLead';

/** What the strip is for: picking the room's game, a catalog that leads elsewhere, or nothing. */
export type StripUse = 'pick' | 'catalog' | null;

/** What the strip is for the player, in the room as the rule reads it. */
export function stripUse(room: LeadRoom): StripUse {
	if (!mayLead(room)) return null;
	return room.view.public === true ? 'catalog' : 'pick';
}
