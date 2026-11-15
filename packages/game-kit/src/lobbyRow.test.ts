// Who's in the room as a game's lobby puts them in the table's row on a computer: a chip for each
// member, bots included, in the room's order, the player's own marked, with their level where the
// room knows it, the host's crown, and a note for a bot and for one who watches.
import { translator } from '@partydita/core';
import { describe, expect, it } from 'vitest';
import type { LobbyMember } from './lobby';
import { lobbyChips } from './lobbyRow';
import { chipWords } from './table';

const kit = translator('en');

const member = (id: string, name: string, extra: Partial<LobbyMember> = {}): LobbyMember => ({
	id,
	name,
	avatar: null,
	host: false,
	away: false,
	watching: false,
	you: false,
	bot: false,
	level: null,
	...extra,
});

const MEMBERS = [
	member('p-ana', 'Ana', { host: true, level: 12 }),
	member('p-beto', 'Beto', { you: true, level: 4 }),
	member('p-caro', 'Caro', { away: true, level: 7 }),
	member('p-dani', 'Dani', { watching: true }),
	member('@bot:1', 'Robotina', { bot: true }),
];

describe('lobbyChips', () => {
	const chips = lobbyChips(kit, MEMBERS);

	it('gives every member a chip, bots included, in the room’s order', () => {
		expect(chips.map(({ seat }) => seat.id)).toEqual([
			'p-ana',
			'p-beto',
			'p-caro',
			'p-dani',
			'@bot:1',
		]);
	});

	it('seats each one by their face and name, faint while they’re away', () => {
		expect(chips[2]?.seat).toEqual({
			id: 'p-caro',
			name: 'Caro',
			avatar: null,
			bot: false,
			away: true,
		});
		expect(chips[4]?.seat.bot).toBe(true);
	});

	it('marks the player’s own, and the host by the crown', () => {
		expect(chips.map(({ you }) => you)).toEqual([false, true, false, false, false]);
		expect(chips.map(({ host }) => host)).toEqual([true, false, false, false, false]);
	});

	it('shows a level where the room knows it, and nothing else at a chip’s end', () => {
		expect(chips.map(({ value }) => value)).toEqual([
			{ level: 12 },
			{ level: 4 },
			{ level: 7 },
			null,
			null,
		]);
		expect(
			chips.every(({ mark, doneAt, gain }) => mark === null && doneAt === null && gain === 0),
		).toBe(true);
	});

	it('notes a bot and one who watches, in game-kit’s words', () => {
		expect(chips.map(({ note }) => note)).toEqual([
			null,
			null,
			null,
			kit('member.watching'),
			kit('member.bot'),
		]);
		expect(
			lobbyChips(kit, [member('@bot:2', 'Chispa', { bot: true, watching: true })])[0]?.note,
		).toBe(`${kit('member.bot')}, ${kit('member.watching')}`);
	});

	it('says each one as a screen reader hears a chip', () => {
		expect(chipWords(kit, chips[0]!)).toBe(
			`Ana, ${kit('member.levelLabel', { level: 12 })}, ${kit('member.host')}`,
		);
		expect(chipWords(kit, chips[1]!)).toBe(
			`${kit('kit.you', { name: 'Beto' })}, ${kit('member.levelLabel', { level: 4 })}`,
		);
		expect(chipWords(kit, chips[4]!)).toBe(`Robotina, ${kit('member.bot')}`);
	});

	it('has none for an empty room', () => {
		expect(lobbyChips(kit, [])).toEqual([]);
	});
});
