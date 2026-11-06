import { describe, expect, it } from 'vitest';
import { createMenu } from './menu';

describe('createMenu', () => {
	it('starts closed, and tells its subscribers now and on every change', () => {
		const menu = createMenu();
		const seen: boolean[] = [];
		const stop = menu.subscribe((open) => seen.push(open));
		menu.setOpen(true);
		menu.setOpen(true);
		menu.setOpen(false);
		stop();
		menu.setOpen(true);
		expect(seen).toEqual([false, true, false]);
	});

	it('closes on Back, and says so, before Back goes anywhere else', () => {
		const menu = createMenu();
		expect(menu.back()).toBe(false);
		menu.setOpen(true);
		expect(menu.back()).toBe(true);
		expect(menu.open).toBe(false);
		expect(menu.back()).toBe(false);
	});
});
