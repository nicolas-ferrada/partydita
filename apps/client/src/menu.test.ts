import { describe, expect, it, vi } from 'vitest';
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

	it('gives Back to the last layer that claimed it, and closes once they all gave it up', () => {
		const menu = createMenu();
		menu.setOpen(true);
		const first = vi.fn();
		const second = vi.fn();
		const releaseFirst = menu.claimBack(first);
		const releaseSecond = menu.claimBack(second);
		expect(menu.back()).toBe(true);
		expect(second).toHaveBeenCalledTimes(1);
		expect(first).not.toHaveBeenCalled();
		expect(menu.open).toBe(true);
		releaseSecond();
		releaseSecond();
		expect(menu.back()).toBe(true);
		expect(first).toHaveBeenCalledTimes(1);
		expect(menu.open).toBe(true);
		releaseFirst();
		expect(menu.back()).toBe(true);
		expect(menu.open).toBe(false);
	});

	it('gives up only one claim of a layer that claimed twice with the same function', () => {
		const menu = createMenu();
		menu.setOpen(true);
		const onBack = vi.fn();
		const release = menu.claimBack(onBack);
		menu.claimBack(onBack);
		release();
		menu.back();
		expect(onBack).toHaveBeenCalledTimes(1);
		expect(menu.open).toBe(true);
	});

	it('leaves Back to whatever is under a closed menu, even with a claim', () => {
		const menu = createMenu();
		const onBack = vi.fn();
		menu.claimBack(onBack);
		expect(menu.back()).toBe(false);
		expect(onBack).not.toHaveBeenCalled();
	});
});
