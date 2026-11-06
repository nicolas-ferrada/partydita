// Picks the platform the app runs on: the one place that knows the concrete platforms.
import type { Platform } from '@partydita/core';
import { createDiscordPlatform } from '@partydita/discord';
import { createWebPlatform } from '@partydita/web';

/** Whether Discord opened the page as an Activity: it always adds these to the page's query. */
export function isDiscordActivity(query: URLSearchParams): boolean {
	return Boolean(query.get('frame_id')) && Boolean(query.get('instance_id'));
}

export function pickPlatform(
	query: URLSearchParams,
	discordClientId: string | undefined,
): Platform {
	return isDiscordActivity(query)
		? createDiscordPlatform({ clientId: discordClientId, query })
		: createWebPlatform();
}
