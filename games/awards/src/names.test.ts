import { screenRoomOf } from '@partydita/game-kit';
import { AUDIENCE_SEAT } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { ANA, BETO, CARO, kit, SEATS, snapshotOf } from './fixtures';
import { ceremonyNames } from './names';

const ZOE = 'p-zoe';

/** The ceremony's names on Beto's screen, the view keeping `kept`. */
const namesWith = (kept: Readonly<Record<string, string>>, seats = SEATS) => {
	const room = screenRoomOf({ ...snapshotOf('award'), seats });
	return ceremonyNames(
		kit,
		() => room,
		() => kept,
	);
};

describe('ceremonyNames', () => {
	it('names one at the table by the room’s name', () => {
		const names = namesWith({ [ANA]: 'Ana before' });
		expect(names.nameOf(ANA)).toBe('Ana');
		expect(names.nameOf(CARO)).toBe('Caro');
	});

	it('names one who left by the name the ceremony kept of them', () => {
		expect(namesWith({ [ZOE]: 'Zoe' }).nameOf(ZOE)).toBe('Zoe');
		const gone = SEATS.filter(({ id }) => id !== CARO);
		expect(namesWith({ [CARO]: 'Caro' }, gone).nameOf(CARO)).toBe('Caro');
	});

	it('says one who left the ceremony doesn’t name is someone who left', () => {
		const names = namesWith({});
		expect(names.nameOf(ZOE)).toBe(kit('scoreboard.gone'));
		for (const id of ['constructor', 'toString', '__proto__']) {
			expect(names.nameOf(id), id).toBe(kit('scoreboard.gone'));
		}
	});

	it('says the audience’s seat is the audience, never as the view names it', () => {
		const names = namesWith({ [AUDIENCE_SEAT]: AUDIENCE_SEAT });
		expect(names.nameOf(AUDIENCE_SEAT)).toBe(kit('scoreboard.audience'));
	});

	it('says “(you)” for the player, and that one is away only where asked', () => {
		const away = SEATS.map((seat) => (seat.id === ANA ? { ...seat, away: true } : seat));
		const names = namesWith({ [ZOE]: 'Zoe' }, away);
		expect(names.labelOf(BETO)).toBe(kit('kit.you', { name: 'Beto' }));
		expect(names.labelOf(ANA)).toBe(kit('kit.away', { name: 'Ana' }));
		expect(names.labelOf(ANA, { away: false })).toBe('Ana');
		expect(names.labelOf(ZOE)).toBe('Zoe');
	});
});
