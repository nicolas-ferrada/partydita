// The stream page, a chunk of its own that an OBS link loads in place of the app: the stream screen's
// stay in the room its owner is in, with no session, told by the platform whether OBS is on air and
// checking its socket as the page shows again; the link forgotten in the tab once it no longer
// works; the avatars' rank rings and flat portraits; a newer build reloaded into between games; and
// the page drawn in the link's language. No sign-in, no consent, no plaza, no sound and no controls.
import { createApiClient, pickLocale, translator, type Platform } from '@partydita/core';
import { createStreamStay } from '@partydita/core/streamStay';
import type { ObsLinkParts } from '@partydita/protocol';
import { provideLevels, providePortraits } from '@partydita/ui';
import { mount } from 'svelte';
import { flatPortrait } from '../flatPortrait';
import { levelsOf } from '../levels';
import { afterPaintIdle } from '../paint';
import { createPortraits } from '../portraits';
import { pageSockets } from '../roomSocket';
import { fetchVersionFile } from '../version/file';
import { createVersionWatch } from '../version/watch';
import { keepLink } from './keptLink';
import { reloadIntoNewer } from './newerBuild';
import StreamPage from './StreamPage.svelte';

/**
 * For as long as the page lives, from the OBS link it was opened with, or the one the tab kept, the
 * platform, which says whether OBS is on air, and the page's own build. The build is the entry's to
 * give, so that this chunk is the same from one build to the next.
 */
export function startStreamPage(
	link: ObsLinkParts,
	platform: Pick<Platform, 'onAir'>,
	build: number,
): void {
	const { key, lang } = link;
	// In the tab too, so that OBS's own refresh opens the stream page again.
	const tab = keepLink(() => window.sessionStorage, link);
	// OBS's browser has no language of its own: the link names the streamer's.
	const locale = pickLocale({ saved: undefined, platform: lang, browser: [] });
	document.documentElement.lang = locale;

	const stay = createStreamStay({
		key,
		api: createApiClient((path, request) => window.fetch(path, request)),
		openSocket: pageSockets(window),
		timers: window,
		now: () => performance.now(),
		random: () => Math.random(),
	});
	// Where OBS can't say, the room hears nothing, and the owner is live only by their own mode.
	const { onAir } = platform;
	if (onAir.available) onAir.subscribe((on) => stay.onAir(on));
	// A link that no longer works opens the app at the next reload, as OBS refreshing the source.
	stay.subscribe((state) => {
		if (state.phase === 'bad_link') tab.forget();
	});
	// OBS hides a source out of view as a browser hides a tab, slowing its timers.
	document.addEventListener('visibilitychange', () => {
		if (document.visibilityState === 'visible') stay.checkNow();
	});

	// The reload opens the stream page again from the link the tab keeps. Where the tab can't keep
	// it, a reload would lose it, so the page stays on its build.
	if (tab.kept) {
		reloadIntoNewer({
			version: createVersionWatch({
				build,
				fetchFile: () => fetchVersionFile((path, init) => window.fetch(path, init)),
				document,
				timers: window,
				now: () => performance.now(),
			}),
			stay,
			reload: () => window.location.reload(),
		});
	}

	// Never in 3D: the stream page has no plaza, and needs no graphics card.
	const portraits = createPortraits({
		paint3D: () => Promise.reject(new Error('The stream page draws portraits flat')),
		drawFlat: (character) => flatPortrait(document, character),
		address: (picture) => URL.createObjectURL(picture),
		idle: afterPaintIdle,
	});
	portraits.setMode('flat');
	providePortraits(portraits);
	provideLevels({
		subscribe: (run) =>
			stay.subscribe((state) =>
				run(levelsOf(state.phase === 'in' ? state.room.view : undefined, undefined)),
			),
	});

	mount(StreamPage, { target: document.body, props: { t: translator(locale), stay } });
}
