// Who streams, as the door of a room where someone streams says it: their names as the room gives
// them, in its order, joined as a game's podium joins them, with the words for one or several.
import { namesList } from '@partydita/game-kit/names';
import type { I18n } from '@partydita/ui';

/** The door's title, in the language on screen. */
export function sayStreamers(i18n: Pick<I18n, 't'>, streamers: readonly string[]): string {
	const names = namesList(streamers, i18n.t('door.and'));
	return i18n.t(streamers.length === 1 ? 'door.streamingOne' : 'door.streamingMany', { names });
}
