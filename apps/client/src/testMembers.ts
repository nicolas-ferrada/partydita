// The test build's members: as many as its setting asks the plaza for, which it walks itself as if
// a room passed their walks on. Each is named after one of the entry's nickname suggestions.
import type { MessageKey } from '@partydita/core';
import { NICKNAME_SUGGESTIONS } from './nicknames';

/**
 * The names of the members a build setting asks for: a whole number from 0 up to as many as there
 * are suggestions, each one named in the language `name` writes, and none when the setting is
 * empty, missing or not a number.
 */
export function testMemberNames(
	setting: string | undefined,
	name: (key: MessageKey) => string,
): string[] {
	const count = Number.parseInt(setting ?? '', 10);
	if (!Number.isFinite(count)) return [];
	return NICKNAME_SUGGESTIONS.slice(0, Math.max(0, count)).map(name);
}
