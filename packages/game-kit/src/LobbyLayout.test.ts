// A game's lobby laid out as the game's world, drawn to HTML: one tree for a phone and a computer,
// which the page's layout lays out. It holds the game's name and line where the app gives them, and
// who picked it for everyone but the host; the game's picture where the app draws one; its words
// with "How to play"; what the game puts in it; what an ask says; and its foot, with who's in the
// room by their faces and how many, the host's "Add a bot", and the start, or who starts it; and in a
// public room, the game's short card alone, with the line on its bots under it, and the game's own
// picture and its line on how it plays where the game gives them. Which of
// it a layout shows, and the list of who's in the room as it opens, take a browser's: the tests
// check it's all there to lay out.
import { translator } from '@partydita/core';
import { createRawSnippet, type Component } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import type { LobbyContext, LobbyMember, LobbySnapshot } from './lobby';
import LobbyLayout from './LobbyLayout.svelte';

const kit = translator('en');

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

/** The room's lobby on `you`'s screen: Sol hosts, with Luna and a bot, Sol alone starting. */
const lobbyOf = (
	you: string,
	bots: LobbySnapshot['bots'] = { more: true, watch: false },
): LobbySnapshot => ({
	selected: { id: 'fake', options: {} },
	contentLocale: 'en' as const,
	contentLocales: ['es', 'en'],
	mayStart: you === 'p-sol',
	members: [
		member('p-sol', 'Sol', { host: true, level: 7 }),
		member('p-luna', 'Luna', { level: 3 }),
		member('@bot:1', 'Robotina', { bot: true }),
	].map((each) => ({ ...each, you: each.id === you })),
	bots,
});

/**
 * The same as a public room, which has no host, where anyone seated leads: Sol and Luna, but not Sky,
 * in its audience.
 */
const publicLobbyOf = (you: string): LobbySnapshot => {
	const lobby = lobbyOf(you);
	return {
		...lobby,
		public: true,
		mayStart: you !== 'p-sky',
		members: lobby.members.map((member) => ({ ...member, host: false })),
	};
};

const context = (extra: Partial<LobbyContext> = {}) => ({
	kit,
	claimBack: () => () => {},
	...extra,
});

const draw = (props: Record<string, unknown>): string =>
	render(LobbyLayout as Component<Record<string, unknown>>, {
		props: {
			context: context(),
			lobby: lobbyOf('p-sol'),
			busy: false,
			description: 'A game in a line.',
			rules: ['First.', 'Second.'],
			onRetry() {},
			onAddBot() {},
			onRemoveBot() {},
			startDisabled: false,
			onstart() {},
			settings: createRawSnippet(() => ({ render: () => '<div class="mine">The options</div>' })),
			...props,
		},
	})
		.body.replace(/<!--.*?-->/gs, '')
		// Only what's drawn: the spaces between tags are Svelte's.
		.replace(/>\s+</g, '><');

const count = (html: string, text: string): number => html.split(text).length - 1;

/** The foot's button that opens who's in the room, as drawn. */
const whoIn = (html: string): string =>
	html.match(/<button type="button" class="who[^"]*"[^>]*>.*?<\/button>/)?.[0] ?? '';

const faces = (html: string): number => html.match(/class="face[\s"]/g)?.length ?? 0;

const HEADING = { name: 'Fake game', line: 'A line on its card' };

describe('LobbyLayout', () => {
	it('heads the lobby with the game’s name and its line, where the app gives them', () => {
		expect(draw({ context: context({ heading: HEADING }) })).toMatch(
			/<div class="title[^"]*"><h3 class="name[^"]*">Fake game<\/h3><p class="line[^"]*">A line on its card<\/p><\/div>/,
		);
		expect(draw({})).not.toMatch(/class="name/);
	});

	it('says "Recommended" over the name of the game the table recommends, with a star, and no other’s', () => {
		const html = draw({ context: context({ heading: { ...HEADING, recommended: true } }) });
		expect(html).toMatch(
			/<div class="title[^"]*"><span class="recommended[^"]*"><svg[^>]*aria-hidden="true"[\s\S]*?<\/svg>Recommended<\/span><h3/,
		);
		expect(draw({ context: context({ heading: HEADING }) })).not.toContain('Recommended');
	});

	it('says who picked the game to everyone but the host', () => {
		expect(draw({ lobby: lobbyOf('p-luna') })).toMatch(
			/<div class="title[^"]*"><p class="by[^"]*">Picked by Sol<\/p>/,
		);
		expect(draw({})).not.toContain('Picked by');
	});

	it('names nobody who picked the game in a public room, where anyone seated may have', () => {
		for (const you of ['p-sol', 'p-luna', 'p-sky']) {
			expect(draw({ lobby: publicLobbyOf(you) })).not.toContain('Picked by');
		}
	});

	it('is in a public room its game’s short card alone: its name, its line and its picture, for anyone in it', () => {
		for (const you of ['p-sol', 'p-luna', 'p-sky']) {
			const html = draw({
				context: context({
					heading: { ...HEADING, recommended: true },
					picture: () => () => {},
				}),
				lobby: publicLobbyOf(you),
			});
			expect(html, you).toMatch(/<div class="lobby brief svelte-[^"]*"/);
			expect(html, you).toMatch(
				/<div class="title[^"]*"><h3 class="name[^"]*">Fake game<\/h3><p class="line[^"]*">A line on its card<\/p><\/div><div class="picture[^"]*"><\/div><div class="bar/,
			);
			// None of the rest: what it plays is the room's, at its defaults, and it lasts seconds.
			expect(html, you).not.toContain('Recommended');
			expect(html, you).not.toContain('A game in a line.');
			expect(html, you).not.toContain(kit('kit.rules'));
			expect(html, you).not.toContain('The options');
		}
		// A room of the player's own keeps all of it.
		const own = draw({ context: context({ heading: { ...HEADING, recommended: true } }) });
		expect(own).toMatch(/<div class="lobby svelte-[^"]*"/);
		for (const piece of ['Recommended', 'A game in a line.', kit('kit.rules'), 'The options']) {
			expect(own).toContain(piece);
		}
	});

	it('says nothing in a public room of bots that would watch the game, keeping the foot one row', () => {
		const html = draw({ lobby: { ...publicLobbyOf('p-sol'), bots: { more: false, watch: true } } });
		expect(html).not.toContain(kit('lobby.botsWatch'));
		expect(whoIn(html)).not.toMatch(/class="who noted/);
	});

	it('gives Start to anyone seated in a public room, which has no host, but no bot to add', () => {
		for (const you of ['p-sol', 'p-luna']) {
			const html = draw({
				context: context({ claimStart: () => () => {} }),
				lobby: publicLobbyOf(you),
			});
			expect(html, you).toMatch(/<div class="bar[^"]*">[\s\S]*<kbd class="enter/);
			expect(html, you).not.toContain(kit('kit.waitHost', { name: 'Sol' }));
			expect(html, you).not.toContain(kit('kit.waitPlayer'));
			expect(html, you).not.toContain(kit('lobby.addBot'));
			expect(html, you).not.toContain(kit('member.host'));
		}
	});

	it('gives the (+) of a public room, which seats its own bots, only its invite', () => {
		const html = draw({
			context: context({ invite: () => Promise.resolve('') }),
			lobby: publicLobbyOf('p-luna'),
		});
		expect(count(html, `aria-label="${kit('lobby.invite')}"`)).toBe(1);
		expect(html).not.toContain(kit('lobby.addPlayers'));
		expect(html).not.toContain(kit('lobby.addBot'));
	});

	it('gives the audience of a public room no bots', () => {
		expect(draw({ lobby: publicLobbyOf('p-sky') })).not.toContain(kit('lobby.addBot'));
	});

	it('tells the audience of a public room it waits for a player to start, naming nobody', () => {
		const html = draw({ lobby: publicLobbyOf('p-sky') });
		expect(html).toMatch(new RegExp(`<p class="waiting[^"]*">${kit('kit.waitPlayer')}</p>`));
		expect(html).not.toContain(kit('kit.waitHost', { name: 'Sol' }));
		expect(html).not.toMatch(/>Start</);
	});

	describe('while a public room counts down to start the game by itself', () => {
		const NOW = 1_793_551_000_000;
		const clock = { now: () => NOW };
		const counting = (you: string, inMs: number): LobbySnapshot => ({
			...publicLobbyOf(you),
			startAt: NOW + inMs,
		});
		/** The countdown's line, as drawn, or '' where there's none. */
		const countOf = (html: string): string =>
			html.match(/<div class="next[^"]*" role="status">(.*?)<\/div>/)?.[1] ?? '';

		it('says when to everyone at the foot, on the server’s clock, its seconds rounded up', () => {
			for (const you of ['p-sol', 'p-sky']) {
				const html = draw({ context: context({ clock }), lobby: counting(you, 7_200) });
				expect(countOf(html), you).toMatch(
					new RegExp(`<p class="count[^"]*" role="timer"><svg[^>]*aria-hidden="true"`),
				);
				expect(countOf(html), you).toContain(kit('kit.nextIn', { seconds: ' 8' }));
			}
		});

		it('keeps the seconds two digits wide, so that nothing moves as they go from 10 to 9', () => {
			const ten = countOf(draw({ context: context({ clock }), lobby: counting('p-sol', 10_000) }));
			const nine = countOf(draw({ context: context({ clock }), lobby: counting('p-sol', 9_000) }));
			expect(ten).toContain(kit('kit.nextIn', { seconds: '10' }));
			expect(nine).toContain(kit('kit.nextIn', { seconds: ' 9' }));
			expect(nine.length).toBe(ten.length);
		});

		it('makes Start “Start now” for anyone seated, which starts it as Start does', () => {
			const html = draw({ context: context({ clock }), lobby: counting('p-luna', 5_000) });
			expect(html).toMatch(
				new RegExp(`<button[^>]*class="button primary[^"]*"[^>]*>\\s*${kit('kit.startNow')}`),
			);
			expect(html).not.toMatch(/>\s*Start\s*</);
		});

		it('marks the row of “Start now” as counting, for its longer words to fit closer to its sides', () => {
			const html = draw({ context: context({ clock }), lobby: counting('p-luna', 5_000) });
			expect(html).toMatch(/<div class="row counting[\s"]/);
			const still = draw({ context: context({ clock }), lobby: publicLobbyOf('p-luna') });
			expect(still).toMatch(/<div class="row[\s"]/);
			expect(still).not.toContain('row counting');
			expect(draw({})).not.toContain('row counting');
		});

		it('tells nobody else they wait for a player, since the room starts it by itself', () => {
			const html = draw({ context: context({ clock }), lobby: counting('p-sky', 5_000) });
			expect(html).not.toContain(kit('kit.waitPlayer'));
			expect(html).not.toContain(kit('kit.startNow'));
		});

		it('keeps an empty status in its place otherwise, for a screen reader to hear it as it comes', () => {
			const html = draw({ context: context({ clock }), lobby: publicLobbyOf('p-sol') });
			expect(html).toMatch(/<div class="next[^"]*" role="status"><\/div>/);
			expect(html).not.toMatch(/class="next counting/);
			expect(html).not.toContain(kit('kit.startNow'));
			expect(html).toMatch(/>\s*Start\s*</);
		});

		it('says nothing of it before the server’s clock is known', () => {
			const unknown = context({ clock: { now: () => null } });
			const html = draw({ context: unknown, lobby: counting('p-sol', 5_000) });
			expect(countOf(html)).toBe('');
			expect(html).toMatch(/>\s*Start\s*</);
		});

		it('says who arrived while it counts over it, to everyone, while the app tells it', () => {
			for (const you of ['p-sol', 'p-sky']) {
				const lobby = { ...counting(you, 20_000), arrived: 'Beto' };
				const html = draw({ context: context({ clock }), lobby });
				expect(countOf(html), you).toMatch(
					new RegExp(
						`^<p class="arrived[^"]*">${kit('kit.arrived', { name: 'Beto' })}</p><p class="count`,
					),
				);
			}
			const html = draw({ context: context({ clock }), lobby: counting('p-sol', 20_000) });
			expect(html).not.toContain('class="arrived');
		});

		it('says nobody arrived once it no longer counts', () => {
			const html = draw({
				context: context({ clock }),
				lobby: { ...publicLobbyOf('p-sol'), arrived: 'Beto' },
			});
			expect(html).not.toContain(kit('kit.arrived', { name: 'Beto' }));
		});
	});

	it('draws the game’s picture where the app gives one, and none otherwise', () => {
		expect(draw({})).not.toMatch(/class="picture/);
		const picture = () => () => {};
		expect(draw({ context: context({ picture }) })).toMatch(
			/<\/div><div class="picture[^"]*"><\/div><div class="about/,
		);
	});

	it('says where the place shows the picture over it already, which a phone then draws none of', () => {
		expect(draw({})).toMatch(/<div class="lobby svelte-[^"]*"/);
		expect(draw({ context: context({ strip: true }) })).toMatch(
			/<div class="lobby strip svelte-[^"]*"/,
		);
	});

	it('says the game in its own words, with "How to play", which opens its rules, over what the game puts in it', () => {
		const html = draw({});
		expect(html).toMatch(
			/<div class="about[^"]*"><p class="description[^"]*">A game in a line\.<\/p><button type="button" class="how[^"]*" aria-haspopup="dialog">.*?<span[^>]*>How to play<\/span><\/button><\/div>/,
		);
		expect(html).toMatch(/<div class="options[^"]*"><div class="mine">The options<\/div><\/div>/);
	});

	it('counts who’s in the room at its foot, by their faces, which open the list of them', () => {
		const html = draw({});
		const who = whoIn(html);
		expect(who).toContain('aria-expanded="false"');
		expect(who).toContain('3 players');
		expect(faces(who)).toBe(3);
		// Closed until pressed.
		expect(html).not.toMatch(/class="list/);
		expect(html).toMatch(
			/<div class="bar[^"]*">.*?<div class="lead[^"]*"><button type="button" class="who/,
		);
	});

	it('counts one, and shows five faces with how many more after them', () => {
		const lobby = lobbyOf('p-sol');
		expect(whoIn(draw({ lobby: { ...lobby, members: lobby.members.slice(0, 1) } }))).toContain(
			'1 player<',
		);
		const many = Array.from({ length: 8 }, (_, i) => member(`p-${i}`, `P${i}`, { you: i === 0 }));
		const who = whoIn(draw({ lobby: { ...lobby, members: many } }));
		expect(faces(who)).toBe(5);
		expect(who).toMatch(/<span class="more[^"]*" aria-hidden="true">\+3<\/span>/);
		expect(who).toContain('8 players');
	});

	it('gives the host "Add a bot" while one more fits, and no one else', () => {
		expect(count(draw({}), `aria-label="${kit('lobby.addBot')}"`)).toBe(1);
		expect(draw({ lobby: lobbyOf('p-sol', { more: false, watch: false }) })).not.toContain(
			kit('lobby.addBot'),
		);
		const html = draw({ lobby: lobbyOf('p-luna') });
		expect(html).not.toContain(kit('lobby.addBot'));
		expect(html).toContain(kit('kit.waitHost', { name: 'Sol' }));
	});

	it('gives the host with room for a bot and an invite one (+) that opens the choice of both', () => {
		const html = draw({ context: context({ invite: () => Promise.resolve('') }) });
		expect(count(html, `aria-label="${kit('lobby.addPlayers')}"`)).toBe(1);
		expect(html).toMatch(
			new RegExp(`aria-label="${kit('lobby.addPlayers')}"[^>]*aria-expanded="false"`),
		);
		expect(html).not.toContain(`aria-label="${kit('lobby.addBot')}"`);
		expect(html).not.toContain(`aria-label="${kit('lobby.invite')}"`);
	});

	it('gives the (+) its one action where only one is there: an invite, or a bot', () => {
		const invite = () => Promise.resolve('');
		const guest = draw({ context: context({ invite }), lobby: lobbyOf('p-luna') });
		expect(count(guest, `aria-label="${kit('lobby.invite')}"`)).toBe(1);
		expect(guest).not.toContain(kit('lobby.addPlayers'));
		const full = draw({
			context: context({ invite }),
			lobby: lobbyOf('p-sol', { more: false, watch: false }),
		});
		expect(count(full, `aria-label="${kit('lobby.invite')}"`)).toBe(1);
		expect(count(draw({}), `aria-label="${kit('lobby.addBot')}"`)).toBe(1);
	});

	it('gives no (+) to someone who isn’t in the room, as in its audience', () => {
		const html = draw({
			context: context({ invite: () => Promise.resolve('') }),
			lobby: lobbyOf('p-sky'),
		});
		expect(html).not.toContain(kit('lobby.invite'));
		expect(html).not.toContain(kit('lobby.addPlayers'));
		expect(html).not.toContain(kit('lobby.addBot'));
	});

	it('says under the count that bots would watch a game they don’t play', () => {
		expect(draw({ lobby: lobbyOf('p-sol', { more: false, watch: true }) })).toMatch(
			new RegExp(`<span class="aside[^"]*">${kit('lobby.botsWatch')}</span>`),
		);
		expect(draw({})).not.toContain(kit('lobby.botsWatch'));
	});

	it('warns one person with a bot that plays that the game is practice, beside a bot’s icon', () => {
		const lobby = lobbyOf('p-sol');
		const alone = { ...lobby, members: lobby.members.filter((each) => each.id !== 'p-luna') };
		const line = draw({ lobby: alone }).match(/<span class="aside[^"]*">(.*?)<\/span>/)?.[1] ?? '';
		expect(line).toContain(kit('lobby.botsPractice'));
		expect(line).toMatch(/<svg[^>]*aria-hidden="true"/);
		expect(draw({})).not.toContain(kit('lobby.botsPractice'));
	});

	it('says kindly to one person in a public room, under its card, that they play with its bots while people arrive', () => {
		const lobby = publicLobbyOf('p-sol');
		const alone = { ...lobby, members: lobby.members.filter((each) => each.id !== 'p-luna') };
		const html = draw({ context: context({ heading: HEADING }), lobby: alone });
		// Under the name and the line, before the foot, beside a bot's icon.
		expect(html).toMatch(
			new RegExp(
				`<p class="line[^"]*">A line on its card</p></div><p class="bots[^"]*"><svg[^>]*aria-hidden="true"[\\s\\S]*?</svg>${kit('lobby.botsMeanwhile')}</p><div class="bar`,
			),
		);
		// The foot's row keeps who's in the room and Start alone.
		expect(whoIn(html)).not.toMatch(/class="who noted/);
		expect(html).not.toMatch(/class="aside/);
		expect(html).not.toContain(kit('lobby.botsPractice'));
		expect(draw({ lobby })).not.toContain(kit('lobby.botsMeanwhile'));
	});

	describe('with a picture of the game’s own for a public room’s card', () => {
		const own = {
			briefPicture: createRawSnippet(() => ({ render: () => '<div class="wheel">Wheel</div>' })),
			briefLine: 'A game each round',
		};
		const alone = (lobby: LobbySnapshot): LobbySnapshot => ({
			...lobby,
			members: lobby.members.filter((each) => each.id !== 'p-luna'),
		});

		it('draws it in its still picture’s place, under the name, with its line on how it plays, then the line on bots', () => {
			const html = draw({
				...own,
				context: context({ heading: HEADING, picture: () => () => {} }),
				lobby: alone(publicLobbyOf('p-sol')),
			});
			expect(html).toMatch(/<div class="lobby brief staged svelte-[^"]*"/);
			expect(html).toMatch(
				new RegExp(
					`<p class="line[^"]*">A line on its card</p></div><div class="stage[^"]*"><div class="fill[^"]*"><div class="wheel">Wheel</div></div></div><p class="pitch[^"]*">A game each round</p><p class="bots[^"]*"><svg[^>]*aria-hidden="true"[\\s\\S]*?</svg>${kit('lobby.botsMeanwhile')}</p><div class="bar`,
				),
			);
			// The still picture gives it its place.
			expect(html).not.toMatch(/class="picture/);
		});

		it('keeps its line on how it plays where bots wouldn’t play', () => {
			const html = draw({ ...own, lobby: publicLobbyOf('p-luna') });
			expect(html).toMatch(/<p class="pitch[^"]*">A game each round<\/p><div class="bar/);
			expect(html).not.toContain(kit('lobby.botsMeanwhile'));
		});

		it('draws neither in a room of the player’s own, which keeps its still picture', () => {
			const html = draw({ ...own, context: context({ picture: () => () => {} }) });
			expect(html).toMatch(/<div class="lobby svelte-[^"]*"/);
			expect(html).toMatch(/<div class="picture[^"]*"><\/div>/);
			expect(html).not.toContain('Wheel');
			expect(html).not.toContain('A game each round');
		});
	});

	it.each(['en', 'es'] as const)(
		'says in %s that practice gives no XP, short enough for the count’s row on a phone',
		(locale) => {
			const words = translator(locale);
			const lobby = lobbyOf('p-sol');
			const alone = { ...lobby, members: lobby.members.filter((each) => each.id !== 'p-luna') };
			const line = draw({ context: context({ kit: words }), lobby: alone }).match(
				/<span class="aside[^"]*">(.*?)<\/span>/,
			)?.[1];
			expect(line).toContain(words('lobby.botsPractice'));
			expect(words('lobby.botsPractice')).toContain('XP');
			// No wider than how many are in the room, over it.
			expect(words('lobby.botsPractice').length).toBeLessThan(
				words('lobby.count', { count: 2 }).length,
			);
			// A public room's own line puts none of it in the player's face.
			expect(words('lobby.botsMeanwhile')).not.toContain('XP');
		},
	);

	it('says what an ask came to, and starts at the foot', () => {
		const html = draw({ note: { kind: 'unanswered' } });
		expect(html).toMatch(/<div class="asked[^"]*"><div class="note[^"]*" role="alert">/);
		expect(html).toMatch(/<div class="bar[^"]*">[\s\S]*Start/);
		expect(draw({})).not.toMatch(/class="asked/);
	});

	it('hints at Enter and A on Start only where the app gives it the keys', () => {
		expect(draw({})).not.toMatch(/<kbd/);
		const html = draw({ context: context({ claimStart: () => () => {} }) });
		expect(html).toMatch(
			/Start\s*<span class="keys[^"]*" aria-hidden="true"><kbd class="enter[^"]*">Enter<\/kbd><kbd class="pad[^"]*">A<\/kbd><\/span>/,
		);
		expect(
			draw({ context: context({ claimStart: () => () => {} }), lobby: lobbyOf('p-luna') }),
		).not.toMatch(/<kbd/);
	});
});
