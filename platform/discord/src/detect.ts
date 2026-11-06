// Whether Discord opened the page: how Discord marks it is Discord's to know, so it lives here.

/** Whether Discord opened the page as an Activity: it always adds these to the page's query. */
export function isDiscordActivity(query: URLSearchParams): boolean {
	return Boolean(query.get('frame_id')) && Boolean(query.get('instance_id'));
}
