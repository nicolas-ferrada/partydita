// An event's page's entry: a page of its own, apart from the app's, so that a guest's phone fetches a
// name's field and a question's screen rather than the plaza and its games. It reads the address,
// writes the theme on the page's root, and mounts the page over the splash.
import { createApiClient } from '@partydita/core';
import { applyScale, applyTheme, createGamepadNavigation } from '@partydita/ui';
import { mount } from 'svelte';
import '../fonts/fredoka.css';
import '../fonts/roboto.css';
import { pageSockets } from '../roomSocket';
import { codeOf, eventMemory } from './address';
import { keepAwake } from './awake';
import EventPage from './EventPage.svelte';
import './page.css';
import { applyPartyType } from './partyType';

applyTheme(document.documentElement, 'phone');
applyPartyType(document.documentElement);
// The page never zooms: a guest's stays a phone's, and the big screen's sizes follow the screen's.
applyScale(document.documentElement, 1);
createGamepadNavigation({ window });
keepAwake(window);
const code = codeOf(window);
mount(EventPage, {
	target: document.body,
	props: {
		code,
		memory: code === null ? null : eventMemory(window, code),
		api: createApiClient((path, request) => window.fetch(path, request)),
		open: pageSockets(window),
		onShown: () => document.getElementById('splash')?.remove(),
	},
});
