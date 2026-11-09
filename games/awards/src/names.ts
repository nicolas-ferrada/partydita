// Who's who in the ceremony, by name: one at the table by the room's name, as every game names its
// players; the audience's seat as the audience; and one who left, whom the room no longer names, by
// the name the ceremony kept of them.
import {
	nameOf,
	namesOf,
	type KitTranslate,
	type Names,
	type ScreenRoom,
} from '@partydita/game-kit';
import { AUDIENCE_SEAT } from '@partydita/protocol';

/**
 * The ceremony's names, from the room as `screen` gives it and the view's names as `kept` does, when
 * asked, so that they follow both.
 */
export function ceremonyNames(
	kit: KitTranslate,
	screen: () => Pick<ScreenRoom, 'you' | 'seats'>,
	kept: () => Readonly<Record<string, string>>,
): Names {
	const room = namesOf(kit, screen);
	const names: Names = {
		nameOf: (id) => {
			const named = kept();
			// Only its own names: an id such as `constructor` mustn't find Object's.
			const left =
				id !== AUDIENCE_SEAT &&
				!screen().seats.has(id) &&
				Object.prototype.hasOwnProperty.call(named, id);
			return left ? (named[id] ?? room.nameOf(id)) : room.nameOf(id);
		},
		labelOf: (id, { away = true } = {}) => {
			const { you, seats } = screen();
			return nameOf(kit, names.nameOf(id), {
				you: id === you,
				away: away && seats.get(id)?.away === true,
			});
		},
	};
	return names;
}
