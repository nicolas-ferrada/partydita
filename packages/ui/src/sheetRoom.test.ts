// The room the open sheets take: how they stand, the tallest's height and whether a keyboard covers
// part of the page, from what each tells until it closes; the box the screen says shows over them;
// and whether it shows through their veils.
import { describe, expect, it } from 'vitest';
import { createSheetRoom, type SheetBox } from './sheetRoom.svelte';

describe('createSheetRoom', () => {
	it('stands nowhere until a sheet tells how it stands, and again once it closes', () => {
		const room = createSheetRoom(() => 'none');
		const sheet = room.open();
		expect(room.stand).toBeUndefined();
		sheet.stand(420, false);
		expect(room.stand).toEqual({ height: 420, keyboard: false });
		sheet.close();
		expect(room.stand).toBeUndefined();
	});

	it('stands as tall as its tallest sheet, with a keyboard if any says so', () => {
		const room = createSheetRoom(() => 'none');
		const friends = room.open();
		const profile = room.open();
		friends.stand(500, false);
		profile.stand(300, false);
		expect(room.stand).toEqual({ height: 500, keyboard: false });
		profile.stand(600, true);
		expect(room.stand).toEqual({ height: 600, keyboard: true });
		profile.close();
		expect(room.stand).toEqual({ height: 500, keyboard: false });
		// A sheet that closes twice takes nothing else with it.
		profile.close();
		expect(room.stand).toEqual({ height: 500, keyboard: false });
	});

	it('follows its sheets as they change', () => {
		const room = createSheetRoom(() => 'none');
		const sheet = room.open();
		sheet.stand(300, false);
		sheet.stand(300, false);
		expect(room.stand).toEqual({ height: 300, keyboard: false });
		sheet.stand(320, false);
		expect(room.stand).toEqual({ height: 320, keyboard: false });
	});

	it('tells a sheet that opens while another is open that it stands over it', () => {
		const room = createSheetRoom(() => 'none');
		const profile = room.open();
		expect(profile.over).toBe(false);
		// Over it, though the one under it hasn't told its stand yet.
		const account = room.open();
		expect(account.over).toBe(true);
		account.close();
		// Closing twice takes nothing else with it.
		account.close();
		expect(room.open().over).toBe(true);
		const alone = createSheetRoom(() => 'none');
		const first = alone.open();
		first.close();
		expect(alone.open().over).toBe(false);
	});

	it('says what the screen says shows over its sheets', () => {
		let box: SheetBox = 'none';
		const room = createSheetRoom(() => box);
		expect(room.box).toBe('none');
		box = 'shown';
		expect(room.box).toBe('shown');
		box = 'away';
		expect(room.box).toBe('away');
	});

	it('says whether the screen shows through its sheets’ veils, which it doesn’t unless told', () => {
		expect(createSheetRoom(() => 'none').clear).toBe(false);
		let clear = true;
		const room = createSheetRoom(
			() => 'none',
			() => clear,
		);
		expect(room.clear).toBe(true);
		clear = false;
		expect(room.clear).toBe(false);
	});
});
