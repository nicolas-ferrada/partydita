import { describe, expect, it } from 'vitest';
import { stillWhileCovered } from './coveredWalking';
import { createMenu } from './menu';

/** A plaza that records each time its walking is turned on or off. */
function fakePlaza() {
	const walking: boolean[] = [];
	return { walking, setWalking: (on: boolean) => void walking.push(on) };
}

describe('stillWhileCovered', () => {
	it('stops the player walking while the menu is open, and lets them walk once it closes', () => {
		const menu = createMenu();
		const plaza = fakePlaza();
		stillWhileCovered(menu, plaza);
		menu.setOpen(true);
		menu.back();
		expect(plaza.walking).toEqual([true, false, true]);
	});

	it('starts with the player still when the menu is already open', () => {
		const menu = createMenu();
		menu.setOpen(true);
		const plaza = fakePlaza();
		stillWhileCovered(menu, plaza);
		expect(plaza.walking).toEqual([false]);
	});

	it('leaves a plaza alone once it stops following the menu', () => {
		const menu = createMenu();
		const plaza = fakePlaza();
		stillWhileCovered(menu, plaza)();
		menu.setOpen(true);
		expect(plaza.walking).toEqual([true]);
	});
});
