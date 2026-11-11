import { describe, expect, it, vi } from 'vitest';
import { answerKeys, placeOfKey } from './answerKeys';

/** A key going down, by what it types and where it is on the keyboard. */
const press = (key: string, code = '') => ({ key, code });

describe('placeOfKey', () => {
	it('picks the place on screen by its number, 1 to 4, the numpad’s too', () => {
		expect(['1', '2', '3', '4'].map((key) => placeOfKey(press(key, `Digit${key}`), 4))).toEqual([
			0, 1, 2, 3,
		]);
		expect(['1', '2', '3', '4'].map((key) => placeOfKey(press(key, `Numpad${key}`), 4))).toEqual([
			0, 1, 2, 3,
		]);
	});

	it('picks it by its letter, A to D, in either case', () => {
		expect(['a', 'b', 'c', 'd'].map((key) => placeOfKey(press(key), 4))).toEqual([0, 1, 2, 3]);
		expect(['A', 'B', 'C', 'D'].map((key) => placeOfKey(press(key), 4))).toEqual([0, 1, 2, 3]);
	});

	it('picks it by the number’s key where the layout types something else there, as AZERTY', () => {
		expect(placeOfKey(press('&', 'Digit1'), 4)).toBe(0);
		expect(placeOfKey(press('é', 'Digit2'), 4)).toBe(1);
		expect(placeOfKey(press("'", 'Digit4'), 4)).toBe(3);
	});

	it('picks nothing past the question’s options, nor with any other key, the arrows included', () => {
		expect(placeOfKey(press('4', 'Digit4'), 3)).toBeNull();
		expect(placeOfKey(press('d', 'KeyD'), 3)).toBeNull();
		for (const [key, code] of [
			['5', 'Digit5'],
			['0', 'Digit0'],
			['e', 'KeyE'],
			['ArrowDown', 'ArrowDown'],
			['ArrowLeft', 'ArrowLeft'],
			['End', 'Numpad1'],
			['Enter', 'Enter'],
			[' ', 'Space'],
			['Escape', 'Escape'],
			['Dead', 'Quote'],
			['ab', ''],
		] as const) {
			expect(placeOfKey(press(key, code), 4), `${key} ${code}`).toBeNull();
		}
	});
});

/** A page with no DOM: its key listeners, what has the focus, and the question's element on it. */
function fakePage() {
	const listeners = new Set<(event: KeyboardEvent) => void>();
	const body = { tagName: 'BODY', isContentEditable: false };
	const page = {
		body,
		activeElement: body as unknown,
		addEventListener: (type: string, listener: (event: KeyboardEvent) => void) => {
			if (type === 'keydown') listeners.add(listener);
		},
		removeEventListener: (type: string, listener: (event: KeyboardEvent) => void) => {
			if (type === 'keydown') listeners.delete(listener);
		},
	};
	// A layer over the game, as the rules or the app's menu, makes what's under it inert.
	let covered = false;
	const focus = vi.fn();
	const at = {
		ownerDocument: page,
		closest: (selector: string) =>
			covered && selector.includes('[inert]') ? { tagName: 'DIV' } : null,
		focus,
	};
	/** A key going down on the page; returns whether something took it. */
	const down = (key: string, code = '', more: Partial<KeyboardEvent> = {}): boolean => {
		let prevented = false;
		const event = {
			key,
			code,
			ctrlKey: false,
			metaKey: false,
			altKey: false,
			shiftKey: false,
			isComposing: false,
			defaultPrevented: false,
			preventDefault: () => void (prevented = true),
			...more,
		};
		for (const listener of [...listeners]) listener(event as unknown as KeyboardEvent);
		return prevented;
	};
	return {
		at: at as unknown as HTMLElement,
		down,
		focus,
		cover: (on: boolean) => void (covered = on),
		focusOn: (element: unknown) => void (page.activeElement = element),
		listening: () => listeners.size,
	};
}

describe('answerKeys', () => {
	function setUp({ count = 4, answers = true } = {}) {
		const page = fakePage();
		const pick = vi.fn<(place: number) => boolean>(() => answers);
		const stop = answerKeys(() => count, pick)(page.at);
		return { ...page, pick, stop };
	}

	it('answers the place a key picks, and takes the key', () => {
		const { down, pick } = setUp();
		expect(down('3', 'Digit3')).toBe(true);
		expect(down('b', 'KeyB')).toBe(true);
		expect(pick.mock.calls).toEqual([[2], [1]]);
	});

	it('leaves the key alone where the question takes no answer, as while it’s read or once picked', () => {
		const { down, pick } = setUp({ answers: false });
		expect(down('1', 'Digit1')).toBe(false);
		expect(pick).toHaveBeenCalledWith(0);
	});

	it('asks nothing of a key that picks no place', () => {
		const { down, pick } = setUp({ count: 2 });
		expect(down('c', 'KeyC')).toBe(false);
		expect(down('ArrowDown', 'ArrowDown')).toBe(false);
		expect(pick).not.toHaveBeenCalled();
	});

	it('does nothing with Ctrl, Cmd or Alt, while a word is composed, in a field or under a layer', () => {
		const { down, pick, cover, focusOn } = setUp();
		expect(down('a', 'KeyA', { ctrlKey: true })).toBe(false);
		expect(down('a', 'KeyA', { metaKey: true })).toBe(false);
		expect(down('1', 'Digit1', { altKey: true })).toBe(false);
		expect(down('a', 'KeyA', { isComposing: true })).toBe(false);
		focusOn({ tagName: 'INPUT', isContentEditable: false });
		expect(down('a', 'KeyA')).toBe(false);
		focusOn({ tagName: 'DIV', isContentEditable: true });
		expect(down('2', 'Digit2')).toBe(false);
		focusOn({ tagName: 'BUTTON', isContentEditable: false });
		cover(true);
		expect(down('2', 'Digit2')).toBe(false);
		expect(pick).not.toHaveBeenCalled();
		cover(false);
		expect(down('2', 'Digit2')).toBe(true);
		expect(pick).toHaveBeenCalledWith(1);
	});

	it('answers with a control focused, and never takes the focus', () => {
		const { down, pick, focus, focusOn } = setUp();
		focusOn({ tagName: 'BUTTON', isContentEditable: false });
		expect(down('d', 'KeyD')).toBe(true);
		expect(pick).toHaveBeenCalledWith(3);
		expect(focus).not.toHaveBeenCalled();
	});

	it('stops listening as the question goes', () => {
		const { stop, listening, down, pick } = setUp();
		expect(listening()).toBe(1);
		stop?.();
		expect(listening()).toBe(0);
		down('1', 'Digit1');
		expect(pick).not.toHaveBeenCalled();
	});
});
