// What the nickname field on the account screen keeps once a save answers: the field stays
// editable while the save is on its way, so the player may have typed on meanwhile.

/**
 * The draft the field keeps once the server saved `sent`: none while it's still what was sent, so
 * that the field shows the saved nickname, or the newer one the player typed meanwhile, unsaved.
 */
export function draftAfterSave(draft: string | undefined, sent: string): string | undefined {
	return draft === sent ? undefined : draft;
}
