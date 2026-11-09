// The plaza's table, where every game is played, as the client knows it: the one the screens seat
// the player at, and the one every game this app has is launched from and played at.
import type { TableId } from '@partydita/plaza';

export const TABLE: TableId = 'games';

/** Every table, in the order the screens list them. */
export const TABLES: readonly TableId[] = [TABLE];
