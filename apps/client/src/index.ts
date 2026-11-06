// The client's entry: picks the platform, starts the translations and mounts the first screen.
import { createI18n } from '@partydita/ui';
import { mount } from 'svelte';
import App from './App.svelte';
import { pickPlatform } from './platform';

const platform = pickPlatform(
	new URLSearchParams(window.location.search),
	import.meta.env.VITE_DISCORD_CLIENT_ID,
);
// Some web views list no languages and only name one.
const i18n = createI18n(platform, [...navigator.languages, navigator.language]);

mount(App, { target: document.body, props: { platform, i18n, commit: __BUILD_COMMIT__ } });
