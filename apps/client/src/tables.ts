// The plaza's tables as the screens name and list them, each after the family of games it hosts.
import type { MessageKey } from '@partydita/core';
import type { TableId } from '@partydita/plaza';

export const TABLE_NAMES = {
	impostor: 'table.impostor',
	tutti: 'table.tutti',
	trivia: 'table.trivia',
	twentyOne: 'table.twentyOne',
} as const satisfies Record<TableId, MessageKey>;

/** Every table, in the order the screens list them. */
export const TABLES = Object.keys(TABLE_NAMES) as readonly TableId[];
