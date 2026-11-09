import type { ChoiceTap } from '@partydita/game-kit';
import type { DilemmaSide } from '@partydita/protocol';
import { describe, expect, it, vi } from 'vitest';
import type { AskNote } from './asks';
import { keyedSide, pickKeys, pickLook, pickOf, shownPick } from './pick';
import { refusalOf } from './refusals';

const VIEW = { index: 3 };

describe('a press on a half', () => {
	const open = { shown: null, open: true };

	it('picks it for the view’s dilemma', () => {
		for (const side of [0, 1] as const) {
			expect(pickOf(VIEW, side, open)).toEqual({
				type: 'game.pick',
				payload: { index: 3, choice: side },
				errors: expect.any(Array),
			});
		}
		expect(pickOf({ index: 7 }, 1, open)?.payload).toEqual({ index: 7, choice: 1 });
	});

	it('changes the pick to the other side', () => {
		expect(pickOf(VIEW, 1, { shown: 0, open: true })?.payload).toEqual({ index: 3, choice: 1 });
	});

	it('sends nothing for the side already shown as the player’s', () => {
		expect(pickOf(VIEW, 0, { shown: 0, open: true })).toBeNull();
		expect(pickOf(VIEW, 1, { shown: 1, open: true })).toBeNull();
	});

	it('sends nothing for one who watches, or while the room opens again', () => {
		expect(pickOf(VIEW, 0, { shown: null, open: false })).toBeNull();
		expect(pickOf(VIEW, 1, { shown: 0, open: false })).toBeNull();
	});
});

describe('the pick as the screen shows it', () => {
	const HEARD = { index: 3, role: 'player', choice: null };
	const tap = (
		choice: DilemmaSide,
		question = 3,
		heard: unknown = HEARD,
	): ChoiceTap<DilemmaSide> => ({
		choice,
		question,
		heard,
	});
	const now = (
		more: { said?: AskNote; server?: DilemmaSide | null; heard?: unknown; index?: number } = {},
	) => ({
		index: 3,
		heard: HEARD,
		said: undefined,
		server: null,
		...more,
	});

	it('shows the tap at once, while it’s on its way', () => {
		expect(shownPick(tap(1), now())).toBe(1);
		expect(shownPick(tap(0), now({ server: 1 }))).toBe(0);
	});

	it('shows the server’s, from the private view, before any tap, as after a reconnection', () => {
		expect(shownPick(null, now())).toBeNull();
		expect(shownPick(null, now({ server: 1 }))).toBe(1);
	});

	it('shows the server’s once the room refused the pick or didn’t answer it', () => {
		const refused: AskNote = {
			kind: 'refused',
			ask: 'pick',
			text: refusalOf('spectator'),
			step: 7,
		};
		const unanswered: AskNote = { kind: 'unanswered', ask: 'pick', step: 7 };
		for (const said of [refused, unanswered]) {
			expect(shownPick(tap(1), now({ said, server: 0 })), said.kind).toBe(0);
			expect(shownPick(tap(1), now({ said, server: null })), said.kind).toBeNull();
		}
	});

	it('keeps the tap where it’s another action the room refused, as the host’s end of the game', () => {
		const said: AskNote = { kind: 'unanswered', ask: 'end', step: 7 };
		expect(shownPick(tap(1), now({ said, server: 0 }))).toBe(1);
	});

	it('shows the server’s once a newer private view came', () => {
		const newer = { index: 3, role: 'player', choice: 0 };
		expect(shownPick(tap(1), now({ heard: newer, server: 0 }))).toBe(0);
	});

	it('shows the server’s on another dilemma than the tap’s', () => {
		expect(shownPick(tap(1, 2), now({ server: null }))).toBeNull();
	});
});

describe('how a half looks as it’s picked', () => {
	it('is open before the player picks, theirs once they do, and the other side faded', () => {
		expect(pickLook(0, null, false)).toBe('open');
		expect(pickLook(1, null, false)).toBe('open');
		expect(pickLook(0, 0, false)).toBe('mine');
		expect(pickLook(1, 0, false)).toBe('other');
	});

	it('is faded for one who watches', () => {
		expect(pickLook(0, null, true)).toBe('other');
		expect(pickLook(1, 1, true)).toBe('other');
	});
});

describe('a key of a physical keyboard', () => {
	it('picks the first option with 1, A and the arrows up and left', () => {
		for (const key of ['1', 'a', 'A', 'ArrowUp', 'ArrowLeft']) expect(keyedSide(key), key).toBe(0);
	});

	it('picks the second with 2, B and the arrows down and right', () => {
		for (const key of ['2', 'b', 'B', 'ArrowDown', 'ArrowRight'])
			expect(keyedSide(key), key).toBe(1);
	});

	it('picks nothing with any other', () => {
		for (const key of ['3', 'c', 'Enter', ' ', 'Tab', 'Escape', 'End', 'Shift', '!', 'á'])
			expect(keyedSide(key), key).toBeNull();
	});
});

/** A page with no DOM: its key listeners, what has the focus, and the pick's element on it. */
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
	// A layer over the game, as a question or the app's menu, makes what's under it inert.
	let covered = false;
	const at = {
		ownerDocument: page,
		closest: (selector: string) =>
			covered && selector.includes('[inert]') ? { tagName: 'DIV' } : null,
	};
	/** A key going down, as the browser hands it to the page; returns whether something took it. */
	const press = (key: string, more: Partial<KeyboardEvent> = {}): boolean => {
		let prevented = false;
		const event = {
			key,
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
		press,
		cover: (on: boolean) => void (covered = on),
		focusOn: (element: unknown) => void (page.activeElement = element),
		listening: () => listeners.size,
	};
}

function setUp(playing = true) {
	const page = fakePage();
	const pick = vi.fn<(side: DilemmaSide) => void>();
	const stop = pickKeys(pick, () => playing)(page.at);
	return { ...page, pick, stop };
}

describe('the pick’s keys on the page', () => {
	it('pick by the half’s place, and take the key from the page, so that it never scrolls', () => {
		const { press, pick } = setUp();
		expect(press('1')).toBe(true);
		expect(press('ArrowDown')).toBe(true);
		expect(press('A')).toBe(true);
		expect(pick.mock.calls).toEqual([[0], [1], [0]]);
	});

	it('take the key even as it picks the side already the player’s, which then sends nothing', () => {
		const { press, pick } = setUp();
		expect(press('2')).toBe(true);
		expect(press('2')).toBe(true);
		expect(pick.mock.calls).toEqual([[1], [1]]);
	});

	it('leave any other key to the page', () => {
		const { press, pick } = setUp();
		for (const key of ['Enter', ' ', 'Tab', 'c']) expect(press(key), key).toBe(false);
		expect(pick).not.toHaveBeenCalled();
	});

	it('do nothing with Ctrl, Cmd or Alt held', () => {
		const { press, pick } = setUp();
		expect(press('1', { ctrlKey: true })).toBe(false);
		expect(press('a', { metaKey: true })).toBe(false);
		expect(press('ArrowRight', { altKey: true })).toBe(false);
		expect(pick).not.toHaveBeenCalled();
	});

	it('do nothing while a word is being composed', () => {
		const { press, pick } = setUp();
		expect(press('a', { isComposing: true })).toBe(false);
		expect(pick).not.toHaveBeenCalled();
	});

	it('do nothing while a field has the focus', () => {
		const { press, pick, focusOn } = setUp();
		for (const tagName of ['INPUT', 'TEXTAREA', 'SELECT']) {
			focusOn({ tagName, isContentEditable: false });
			expect(press('2'), tagName).toBe(false);
		}
		focusOn({ tagName: 'DIV', isContentEditable: true });
		expect(press('b')).toBe(false);
		expect(pick).not.toHaveBeenCalled();
	});

	it('do nothing while a dialog covers the game, and pick again once it’s gone', () => {
		const { press, pick, cover } = setUp();
		cover(true);
		expect(press('1')).toBe(false);
		expect(pick).not.toHaveBeenCalled();
		cover(false);
		expect(press('1')).toBe(true);
		expect(pick).toHaveBeenCalledWith(0);
	});

	it('leave every key to the page for one who watches', () => {
		const { press, pick } = setUp(false);
		for (const key of ['1', '2', 'a', 'B', 'ArrowUp', 'ArrowRight'])
			expect(press(key), key).toBe(false);
		expect(pick).not.toHaveBeenCalled();
	});

	it('stop as the pick goes, at the reveal', () => {
		const { press, pick, stop, listening } = setUp();
		stop?.();
		expect(listening()).toBe(0);
		expect(press('1')).toBe(false);
		expect(pick).not.toHaveBeenCalled();
	});
});
