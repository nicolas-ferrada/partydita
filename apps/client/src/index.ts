// The client's entry: picks the platform, starts the translations, the views and the controls that
// drive them, and mounts the first screen.
import { createGamepadNavigation, createI18n, createKeyActions } from '@partydita/ui';
import { mount } from 'svelte';
import App from './App.svelte';
import { pickPlatform } from './platform';
import { browserLoader } from './plaza';
import { createViews } from './views';
import { walkerCount } from './walkers';

const platform = pickPlatform(
	new URLSearchParams(window.location.search),
	import.meta.env.VITE_DISCORD_CLIENT_ID,
);
// Some web views list no languages and only name one.
const i18n = createI18n(platform, [...navigator.languages, navigator.language]);
const views = createViews();

// For as long as the page lives. With no control focused, A and Enter sit at the table the player
// stands next to, and B and Escape go back from a table to the plaza.
createGamepadNavigation({ window, onAction: views.action, onBack: views.back });
createKeyActions({ window, onAction: views.action, onBack: views.back });

// The strip is capped lower on a phone. The platform says which this is when it knows, and
// otherwise a finger as the main pointer says phone.
const device =
	platform.device ?? (window.matchMedia('(pointer: coarse)').matches ? 'mobile' : 'desktop');

mount(App, {
	target: document.body,
	props: {
		platform,
		i18n,
		commit: __BUILD_COMMIT__,
		plazaLoader: browserLoader({
			window,
			walkers: walkerCount(import.meta.env.VITE_PLAZA_TEST_WALKERS),
			device,
		}),
		readout: import.meta.env.VITE_PLAZA_READOUT === '1',
		views,
	},
});
