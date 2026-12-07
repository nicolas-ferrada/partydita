import { describe, expect, it } from 'vitest';
import type { GameModule, GameTranslation } from './index';

// A game's texts as its folder ships them. The other language's are marked, not translated:
// Spanish lives in locale files alone.
const en = {
	turn: 'Your turn, {name}',
	ready: 'Ready',
} as const satisfies Record<string, string>;

const es: GameTranslation<typeof en> = {
	turn: '[es] Your turn, {name}',
	ready: '[es] Ready',
};

const pt: GameTranslation<typeof en> = {
	turn: '[pt] Your turn, {name}',
	ready: '[pt] Ready',
};

const said: string[] = [];

const game: GameModule<typeof en> = {
	id: 'quiz',
	texts: { en, es, pt },
	mountLobby(_target, { t, kit }) {
		said.push(t('ready'), kit('lobby.players', { count: 3 }));
		// @ts-expect-error: not one of the game's keys.
		said.push(t('missing'));
		// @ts-expect-error: one of the app's texts, which game-kit's pieces don't say.
		said.push(kit('room.leave'));
		return { unmount() {} };
	},
	mount(_target, { t }) {
		said.push(t('turn', { name: 'Ana' }), t('ready'));
		// @ts-expect-error: the text has a name to fill in.
		said.push(t('turn'));
		// @ts-expect-error: not one of the game's keys.
		said.push(t('missing'));
		return { unmount: () => Promise.resolve() };
	},
};

describe('GameModule', () => {
	it('takes a game with texts of its own wherever the app lists any game', () => {
		const listed: GameModule = game;
		expect(listed.texts.es.ready).toBe('[es] Ready');
	});

	it('takes a translation with exactly the English keys', () => {
		// @ts-expect-error: a translation lacking a key.
		const lacking: GameTranslation<typeof en> = { turn: '[es] Your turn, {name}' };
		expect(Object.keys(lacking)).toEqual(['turn']);
	});
});
