// Trivia's lobby drawn to HTML from fake snapshots of the room's lobby, as the production client
// lays it out: the host picks the pace and the words' language, with the advanced options closed,
// and starts it from the foot; everyone else reads the pace and the words' language and waits for
// the host; everyone sees who's in the room.
import {
	FORGETFUL,
	type LobbyContext,
	type LobbyMember,
	type LobbySnapshot,
} from '@partydita/game-kit';
import type { QuizOptions } from '@partydita/protocol';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import { kit, translatorOf } from '../fixtures';
import { en } from '../texts/en';
import { es } from '../texts/es';
import Lobby from './Lobby.svelte';
import { QUIZ } from './options';

const t = translatorOf(en);

/** Trivia's options as the room holds them at the normal pace, defaults filled in. */
const HELD: QuizOptions = {
	questions: 10,
	categories: [],
	answerSec: 20,
	speed: true,
	doubleLast: true,
};

const member = (id: string, name: string, extra: Partial<LobbyMember> = {}): LobbyMember => ({
	id,
	name,
	avatar: 'p:rocket',
	host: false,
	away: false,
	watching: false,
	you: false,
	bot: false,
	level: null,
	...extra,
});

/** The room's lobby on `you`'s screen: Sol hosts, with Luna and a bot, Trivia picked. */
function lobbyOf(
	you: string,
	{
		selected = { id: QUIZ, options: HELD },
		bots = { more: true, watch: false },
	}: Partial<LobbySnapshot> = {},
): LobbySnapshot {
	const members = [
		member('p-sol', 'Sol', { host: true }),
		member('p-luna', 'Luna'),
		member('@bot:1', 'Robotina', { bot: true }),
	].map((each) => ({ ...each, you: each.id === you }));
	return { selected, contentLocale: 'es', members, bots };
}

/** The lobby's context, with the room fixed at `lobby`, sending nothing anywhere. */
function contextOf(lobby: LobbySnapshot, texts = t): LobbyContext<typeof en> {
	return {
		room: {
			subscribe(run) {
				run(lobby);
				return () => {};
			},
			state: lobby,
		},
		act: () => new Promise(() => {}),
		t: texts,
		kit,
		memory: FORGETFUL,
		claimBack: () => () => {},
	};
}

/** The lobby's HTML, without the markers Svelte leaves for hydration. */
const draw = (lobby: LobbySnapshot, texts = t): string =>
	render(Lobby, { props: { context: contextOf(lobby, texts) } }).body.replace(/<!--.*?-->/g, '');

/** The pace the host's picker shows pressed, by its name's key, or none. */
const pressedPace = (html: string): string | undefined =>
	/aria-pressed="true"[^>]*>\s*<span class="name[^"]*">(kit\.\w+)</.exec(html)?.[1];

const holding = (options: Partial<QuizOptions>) =>
	lobbyOf('p-sol', { selected: { id: QUIZ, options: { ...HELD, ...options } } });

describe('Trivia’s lobby', () => {
	it('lets the host pick the pace, the one the room holds pressed, and start it from the foot', () => {
		const html = draw(lobbyOf('p-sol'));
		expect(html).toContain(kit('kit.pace'));
		expect(pressedPace(html)).toBe('kit.normal');
		for (const minutes of [2, 3, 6]) expect(html).toContain(kit('kit.minutes', { minutes }));
		expect(html).not.toContain(kit('kit.custom'));
		expect(html).toContain(kit('kit.start'));
		expect(html).not.toContain(t('lobby.pickGame'));
	});

	it('presses the pace every option of which the room holds', () => {
		expect(pressedPace(draw(holding({ questions: 5, answerSec: 15 })))).toBe('kit.quick');
		expect(pressedPace(draw(holding({ questions: 20 })))).toBe('kit.long');
	});

	it('says "Custom", with no pace pressed, when the room’s options match none', () => {
		for (const options of [
			{ questions: 15 },
			{ answerSec: 30 },
			{ categories: ['history'] },
			{ speed: false },
			{ doubleLast: false },
		]) {
			const html = draw(holding(options));
			expect(html, JSON.stringify(options)).toContain(kit('kit.custom'));
			expect(pressedPace(html), JSON.stringify(options)).toBeUndefined();
		}
	});

	it('offers the words’ language outside the pace', () => {
		const html = draw(lobbyOf('p-sol'));
		expect(html).toContain(kit('kit.gameLanguage'));
		expect(html).toMatch(/aria-pressed="true"[^>]*lang="es"[^>]*>Español</);
	});

	it('keeps the advanced options closed until the host opens them', () => {
		const html = draw(lobbyOf('p-sol'));
		expect(html).toContain(kit('kit.advanced'));
		expect(html).toContain('aria-expanded="false"');
		expect(html).not.toContain(t('option.questions'));
		expect(html).not.toContain(t('option.categories'));
	});

	it('asks the host to pick the game first, with "Start" off, until the room holds it', () => {
		const html = draw(lobbyOf('p-sol', { selected: null }));
		expect(html).toContain(t('lobby.pickGame'));
		expect(html).not.toContain(kit('kit.custom'));
		expect(pressedPace(html)).toBeUndefined();
		expect(html).toMatch(/<button[^>]*disabled[^>]*>\s*kit\.start/);
	});

	it('shows everyone else the pace and the words’ language, and who starts it', () => {
		const html = draw(lobbyOf('p-luna'));
		expect(html).toContain(
			kit('kit.paceIs', { pace: kit('kit.normal'), length: kit('kit.minutes', { minutes: 3 }) }),
		);
		expect(html).toContain(kit('kit.gameInEs'));
		expect(html).toContain(kit('kit.waitHost', { name: 'Sol' }));
		expect(html).not.toContain(kit('kit.start'));
		expect(html).not.toContain(`>${kit('kit.pace')}<`);
		expect(html).not.toContain(kit('kit.advanced'));
	});

	it('shows everyone else "Custom" when the room’s options match no pace', () => {
		const custom = lobbyOf('p-luna', {
			selected: { id: QUIZ, options: { ...HELD, categories: ['latam'] } },
		});
		expect(draw(custom)).toContain(kit('kit.custom'));
	});

	it('says the game’s line, with its rules behind the "?", in each language', () => {
		const html = draw(lobbyOf('p-luna'));
		expect(html).toContain(t('description'));
		expect(html).toContain(`aria-label="${kit('kit.rules')}"`);
		expect(draw(lobbyOf('p-luna'), translatorOf(es))).toContain(es.description);
	});

	it('lists who’s in the room, with the host’s way to change the bots', () => {
		const hosting = draw(lobbyOf('p-sol'));
		expect(hosting).toContain(kit('lobby.players', { count: 3 }));
		expect(hosting).toContain(kit('member.removeBot', { name: 'Robotina' }));
		expect(hosting).toContain(kit('lobby.addBot'));
		const waiting = draw(lobbyOf('p-luna'));
		expect(waiting).not.toContain(kit('member.removeBot', { name: 'Robotina' }));
		expect(waiting).not.toContain(kit('lobby.addBot'));
	});
});
