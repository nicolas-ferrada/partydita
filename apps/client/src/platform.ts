// Picks the platform the app runs on: the one place that knows the concrete platforms.
import type { Platform } from '@partydita/core';
import { createDiscordPlatform, isDiscordActivity } from '@partydita/discord';
import { createWebPlatform } from '@partydita/web';

export function pickPlatform(
	query: URLSearchParams,
	discordClientId: string | undefined,
): Platform {
	return isDiscordActivity(query)
		? createDiscordPlatform({ clientId: discordClientId, query, page: window, timers: window })
		: createWebPlatform();
}
