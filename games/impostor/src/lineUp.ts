// Players in the order the plaza's strip shows them at the table, so that each one's card sits under
// their avatar while the strip shows.

/**
 * `ids` from the strip's left to its right (`atTable`), then those it doesn't show, as they were.
 * As they were while the strip doesn't show.
 */
export function lineUp(ids: readonly string[], atTable: readonly string[]): readonly string[] {
	if (atTable.length === 0) return ids;
	const shown = atTable.filter((id) => ids.includes(id));
	return [...shown, ...ids.filter((id) => !shown.includes(id))];
}
