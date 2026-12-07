// "Your profile" drawn to HTML as it mounts, under its frame's shape or after: while the frame's one
// shape stands for it, nothing of its own, neither shapes of its parts nor its words, nor what came,
// which shows once the frame's shape goes, fading in once.
import { LOCALES, translator, type Session } from '@partydita/core';
import type { PublicUser } from '@partydita/protocol';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import { COMMUNITY_INVITE } from '../communityLinks';
import { GAMES } from '../gameHost/registry';
import ProfileScreen from './ProfileScreen.svelte';

const t = translator('en');

const unexpected = (): never => {
	throw new Error('drawing the profile sends nothing');
};
/** A session that drawing the profile never uses: it asks for the profile once it runs. */
const SESSION: Pick<Session, 'send' | 'replaceWith'> = {
	send: unexpected,
	replaceWith: unexpected,
};

const LUNA: PublicUser = {
	id: 'p-luna',
	name: 'Luna',
	kind: 'user',
	avatar: null,
	character: null,
	level: 4,
};

function draw(covered?: boolean): string {
	return render(ProfileScreen, {
		props: {
			i18n: { locale: 'en', offered: LOCALES, t, setLocale() {} },
			session: SESSION,
			player: LUNA,
			games: GAMES,
			threeD: false,
			signInWith: undefined,
			editing: false,
			onEdit() {},
			onMaintenance() {},
			onLoading() {},
			live: false,
			links: { invite: COMMUNITY_INVITE, open: undefined },
			claimBack: () => () => {},
			onStep() {},
			onTry() {},
			onPlay() {},
			shop: {
				subscribe(run: (state: { shop: undefined; refused: false }) => void) {
					run({ shop: undefined, refused: false });
					return () => {};
				},
				replace() {},
				buy: () => Promise.reject(new Error('nothing is bought here')),
			},
			...(covered === undefined ? {} : { covered }),
		},
	}).body.replace(/<!--.*?-->/gs, '');
}

describe('“Your profile” as it mounts', () => {
	it('draws nothing of its own while its frame’s shape stands for it', () => {
		const html = draw(true);
		expect(html).not.toContain('Luna');
		expect(html).not.toContain(t('profile.loading'));
		expect(html).not.toMatch(/class="shape[\s"]/);
		expect(html.trim()).toBe('');
	});

	it('shows the profile once its frame’s shape went', () => {
		for (const covered of [false, undefined]) {
			const html = draw(covered);
			expect(html, `${covered}`).toContain('Luna');
			expect(html, `${covered}`).toContain(t('profile.edit'));
		}
	});
});
