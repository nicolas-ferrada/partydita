// The accounts a player signs in with, by the names players know them by.
import type { MessageKey } from '@partydita/core';
import type { Provider } from '@partydita/protocol';

export const PROVIDER_NAMES = {
	discord: 'provider.discord',
	google: 'provider.google',
	steam: 'provider.steam',
} as const satisfies Record<Provider, MessageKey>;
