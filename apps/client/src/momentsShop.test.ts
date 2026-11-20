import { describe, expect, it } from 'vitest';
import { createMenu } from './menu';
import { createMomentsShop } from './momentsShop';

/** The gestures' sheet, open, and the Shop over it. */
function opened() {
	const sheet = createMenu();
	const shop = createMomentsShop(sheet);
	sheet.setOpen(true);
	return { sheet, shop };
}

describe('createMomentsShop', () => {
	it('opens the Shop over the sheet on the gesture pressed, and on another one pressed after', () => {
		const { shop } = opened();
		expect(shop.state).toBeNull();
		shop.open('bow');
		expect(shop.state).toBe('bow');
		shop.close();
		shop.open('cumbia');
		expect(shop.state).toBe('cumbia');
	});

	it('goes back to the sheet with Back, which then closes the sheet', () => {
		const { sheet, shop } = opened();
		shop.open('bow');
		expect(sheet.back()).toBe(true);
		expect(shop.state).toBeNull();
		expect(sheet.open).toBe(true);
		expect(sheet.back()).toBe(true);
		expect(sheet.open).toBe(false);
	});

	it('gives Back up as its own Back or a save closes it, and takes it once however often it opens', () => {
		const { sheet, shop } = opened();
		shop.open('bow');
		shop.open('bow');
		shop.close();
		expect(sheet.back()).toBe(true);
		expect(sheet.open).toBe(false);
	});

	it('goes with the sheet, which opens again on its own', () => {
		const { sheet, shop } = opened();
		shop.open('bow');
		sheet.setOpen(false);
		expect(shop.state).toBeNull();
		sheet.setOpen(true);
		expect(shop.state).toBeNull();
		expect(sheet.back()).toBe(true);
		expect(sheet.open).toBe(false);
	});

	it('opens nothing while the sheet is closed', () => {
		const shop = createMomentsShop(createMenu());
		shop.open('bow');
		expect(shop.state).toBeNull();
	});

	it('tells each change', () => {
		const { shop } = opened();
		const told: (string | null)[] = [];
		shop.subscribe((gesture) => told.push(gesture));
		shop.open('bow');
		shop.close();
		expect(told).toEqual([null, 'bow', null]);
	});
});
