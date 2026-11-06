// The client's entry: picks the platform, starts the translations and the gamepad navigation, and
// mounts the first screen.
import { createGamepadNavigation, createI18n } from '@partydita/ui';
import { mount } from 'svelte';
import App from './App.svelte';
import { pickPlatform } from './platform';

const platform = pickPlatform(
	new URLSearchParams(window.location.search),
	import.meta.env.VITE_DISCORD_CLIENT_ID,
);
// Some web views list no languages and only name one.
const i18n = createI18n(platform, [...navigator.languages, navigator.language]);

// For as long as the page lives. No screen has anywhere to go back to yet, or an action of its
// own for A with no control focused, so B does nothing and neither does A then.
createGamepadNavigation({ window });

mount(App, {
	target: document.body,
	props: {
		platform,
		i18n,
		commit: __BUILD_COMMIT__,
		readout: import.meta.env.VITE_PLAZA_READOUT === '1',
	},
});
