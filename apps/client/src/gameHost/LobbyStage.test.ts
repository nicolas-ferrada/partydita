// A game's lobby where its module didn't come, drawn to HTML in English and Spanish: why, with "Try
// again", or, where a newer build took the module away, that a new version is ready, with the
// platform's relaunch and no "Try again"; and neither while the place's own shape stands for it.
import {
	LOCALES,
	translator,
	type Locale,
	type Platform,
	type RoomConnection,
} from '@partydita/core';
import type { I18n } from '@partydita/ui';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import { fakeCard } from './fakeCard';
import type { LobbyLauncher, LobbyShown } from './lobby';
import LobbyStage from './LobbyStage.svelte';
import type { ListedGame } from './registry';

const RELOAD: Platform['relaunch'] = {
	available: true,
	label: 'newVersion.reload',
	missingGame: 'newVersion.missingGame',
	run() {},
};

const GAME: ListedGame = {
	id: 'quiz',
	entry: {
		name: { en: 'Trivia night', es: 'Noche de trivia', pt: '[pt] Trivia night' },
		card: fakeCard('Quick questions'),
		load: () => new Promise(() => {}),
		available: true,
	},
};

/** The lobby as HTML, its game's lobby showing as `shown` says. */
function drawn(locale: Locale, shown: LobbyShown, covered = false): string {
	const launch: LobbyLauncher = () => ({
		subscribe(run) {
			run(shown);
			return () => {};
		},
		state: shown,
		attach: () => () => {},
		retry() {},
	});
	const i18n: I18n = { locale, offered: LOCALES, t: translator(locale), setLocale() {} };
	return render(LobbyStage, {
		props: {
			i18n,
			game: GAME,
			connection: {} as RoomConnection,
			launch,
			members: 2,
			covered,
			relaunch: RELOAD,
		},
	}).body.replace(/<!--.*?-->/gs, '');
}

/** Why the lobby isn't there, in words, and its button's. */
const noteOf = (html: string) => {
	const note = /<div class="failed[^"]*" role="alert">(.*?)<\/div>/s.exec(html)?.[1] ?? '';
	return {
		said: /<p[^>]*>(.*?)<\/p>/s.exec(note)?.[1] ?? '',
		buttons: [...note.matchAll(/<button[^>]*>(.*?)<\/button>/gs)].map(([, inside = '']) =>
			inside.replace(/<[^>]+>/g, '').trim(),
		),
	};
};

describe.each<Locale>(['en', 'es'])('a game’s lobby whose module didn’t come, in %s', (locale) => {
	const t = translator(locale);

	it('says it couldn’t load the game, with “Try again”', () => {
		expect(noteOf(drawn(locale, 'failed'))).toEqual({
			said: t('game.loadFailed'),
			buttons: [t('failure.retry')],
		});
	});

	it('says a new version is ready, with the platform’s relaunch, where a newer build took it away', () => {
		expect(noteOf(drawn(locale, 'outdated'))).toEqual({
			said: t('newVersion.title'),
			buttons: [t('newVersion.reload')],
		});
	});

	it('says neither while the place’s shape stands for the lobby', () => {
		for (const shown of ['failed', 'outdated'] as const)
			expect(noteOf(drawn(locale, shown, true))).toEqual({ said: '', buttons: [] });
	});
});
