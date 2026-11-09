import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { BackClaim } from './context';
import { leaveOnBack } from './leaveOnBack';

// No DOM here: the page's elements are these, which the attachment tells as the browser's.
class FakeNode {}
class FakeElement extends FakeNode {
	constructor(readonly blur: () => void) {
		super();
	}
}

beforeEach(() => {
	vi.stubGlobal('Node', FakeNode);
	vi.stubGlobal('HTMLElement', FakeElement);
});

afterEach(() => {
	vi.unstubAllGlobals();
});

/** An element that holds two fields, with no DOM: its focus listeners and what has the focus. */
function fakeFields() {
	const listeners = new Map<string, Set<(event: FocusEvent) => void>>();
	const page = { activeElement: null as unknown };
	// The field with the focus lets it go, to nothing.
	const blur = vi.fn(() => focus(null));
	const first = new FakeElement(blur);
	const second = new FakeElement(blur);
	const outside = new FakeElement(vi.fn());
	const node = {
		ownerDocument: page,
		contains: (other: unknown) => other === first || other === second,
		addEventListener: (type: string, listener: (event: FocusEvent) => void) => {
			if (!listeners.has(type)) listeners.set(type, new Set());
			listeners.get(type)?.add(listener);
		},
		removeEventListener: (type: string, listener: (event: FocusEvent) => void) =>
			void listeners.get(type)?.delete(listener),
	};
	const fire = (type: string, relatedTarget: unknown = null): void => {
		for (const listener of [...(listeners.get(type) ?? [])])
			listener({ relatedTarget } as unknown as FocusEvent);
	};
	/** The focus moves from what has it to `to`, as the browser says it. */
	const focus = (to: unknown): void => {
		const from = page.activeElement;
		if (from === first || from === second) fire('focusout', to);
		page.activeElement = to;
		if (to === first || to === second) fire('focusin', from);
	};
	return { node: node as unknown as HTMLElement, first, second, outside, blur, focus, listeners };
}

/** The game's Back, as `Play.claimBack` takes it: the last claim's, until it's given up. */
function fakeBack() {
	const claims: (() => void)[] = [];
	const claimBack = vi.fn<(onBack: () => void, claim?: BackClaim) => () => void>((onBack) => {
		claims.push(onBack);
		return () => {
			const at = claims.lastIndexOf(onBack);
			if (at >= 0) claims.splice(at, 1);
		};
	});
	return { claimBack, back: () => claims.at(-1)?.(), claimed: () => claims.length };
}

describe('leaveOnBack', () => {
	it('takes Back while one of its fields has the focus, and Back leaves the field', () => {
		const fields = fakeFields();
		const back = fakeBack();
		leaveOnBack(back.claimBack)(fields.node);
		expect(back.claimed()).toBe(0);
		fields.focus(fields.first);
		expect(back.claimed()).toBe(1);
		back.back();
		expect(fields.blur).toHaveBeenCalledOnce();
	});

	it('claims Back as a field’s, which covers nothing, rather than as a layer’s', () => {
		const fields = fakeFields();
		const back = fakeBack();
		leaveOnBack(back.claimBack)(fields.node);
		fields.focus(fields.first);
		expect(back.claimBack).toHaveBeenCalledWith(expect.any(Function), 'field');
	});

	it('gives Back up once the focus leaves its fields, so the next Back goes on as usual', () => {
		const fields = fakeFields();
		const back = fakeBack();
		leaveOnBack(back.claimBack)(fields.node);
		fields.focus(fields.first);
		back.back();
		expect(back.claimed()).toBe(0);
		fields.focus(fields.first);
		fields.focus(fields.outside);
		expect(back.claimed()).toBe(0);
	});

	it('keeps its one claim as the focus moves from one of its fields to another', () => {
		const fields = fakeFields();
		const back = fakeBack();
		leaveOnBack(back.claimBack)(fields.node);
		fields.focus(fields.first);
		fields.focus(fields.second);
		expect(back.claimBack).toHaveBeenCalledOnce();
		expect(back.claimed()).toBe(1);
	});

	it('gives Back up as it goes, a field still focused', () => {
		const fields = fakeFields();
		const back = fakeBack();
		const stop = leaveOnBack(back.claimBack)(fields.node);
		fields.focus(fields.first);
		stop();
		expect(back.claimed()).toBe(0);
		expect([...fields.listeners.values()].every((set) => set.size === 0)).toBe(true);
	});
});
