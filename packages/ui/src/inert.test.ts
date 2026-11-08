import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { inertWhile } from './inert';

/**
 * An element with no DOM: its attributes, the tabIndex they give it, and the elements under it. A
 * control, such as a button, is in the Tab order unless its tabindex says otherwise, and anything
 * else only with a tabindex.
 */
class FakeElement {
	readonly nodeType = 1;
	inert = false;
	readonly children: FakeElement[] = [];
	readonly #attributes = new Map<string, string>();
	readonly #control: boolean;

	constructor(control: boolean, tabindex?: string) {
		this.#control = control;
		if (tabindex !== undefined) this.#attributes.set('tabindex', tabindex);
	}

	get tabIndex(): number {
		const tabindex = this.#attributes.get('tabindex');
		return tabindex === undefined ? (this.#control ? 0 : -1) : Number(tabindex);
	}

	getAttribute(name: string): string | null {
		return this.#attributes.get(name) ?? null;
	}

	setAttribute(name: string, value: string): void {
		this.#attributes.set(name, value);
	}

	removeAttribute(name: string): void {
		this.#attributes.delete(name);
	}

	/** Whether the selector of what can take the focus matches it. */
	matches(): boolean {
		return this.#control || this.#attributes.has('tabindex');
	}

	querySelectorAll(): FakeElement[] {
		return this.descendants().filter((element) => element.matches());
	}

	descendants(): FakeElement[] {
		return this.children.flatMap((child) => [child, ...child.descendants()]);
	}
}

/** Observers of the fake elements, which a test tells of each element added. */
const observers = new Set<FakeObserver>();

class FakeObserver {
	readonly #callback: MutationCallback;
	#target: FakeElement | undefined;

	constructor(callback: MutationCallback) {
		this.#callback = callback;
	}

	observe(target: FakeElement): void {
		this.#target = target;
		observers.add(this);
	}

	disconnect(): void {
		observers.delete(this);
	}

	/** Tells it that `node` was added under `parent`, if that's where it watches. */
	added(parent: FakeElement, node: FakeElement): void {
		const target = this.#target;
		if (target === undefined || (parent !== target && !target.descendants().includes(parent)))
			return;
		const record = { addedNodes: [node] } as unknown as MutationRecord;
		this.#callback([record], this as unknown as MutationObserver);
	}
}

/** Adds `child` under `parent`, as a page that shows something new would. */
function add(parent: FakeElement, child: FakeElement): void {
	parent.children.push(child);
	for (const observer of observers) observer.added(parent, child);
}

function element(...children: FakeElement[]): FakeElement {
	const created = new FakeElement(false);
	for (const child of children) created.children.push(child);
	return created;
}

const button = (tabindex?: string) => new FakeElement(true, tabindex);

/** Covers `cover` by hand, as a browser without inert needs, and returns what uncovers it. */
function coverByHand(cover: FakeElement): () => void {
	const uncover = inertWhile(true, false)(cover as unknown as HTMLElement);
	if (typeof uncover !== 'function') throw new Error('A cover by hand returns its end.');
	return uncover;
}

beforeEach(() => {
	vi.stubGlobal('MutationObserver', FakeObserver);
});

afterEach(() => {
	vi.unstubAllGlobals();
	observers.clear();
});

describe('inertWhile, where the browser has inert', () => {
	it('makes the element inert while on, and only that', () => {
		const control = button();
		const cover = element(control);
		inertWhile(true, true)(cover as unknown as HTMLElement);
		expect(cover.inert).toBe(true);
		expect(cover.getAttribute('aria-hidden')).toBeNull();
		expect(control.getAttribute('tabindex')).toBeNull();
		inertWhile(false, true)(cover as unknown as HTMLElement);
		expect(cover.inert).toBe(false);
	});
});

describe('inertWhile, where the browser has no inert', () => {
	it('hides the element from screen readers and takes its controls out of the Tab order', () => {
		const plain = button();
		const ordered = button('2');
		const scripted = new FakeElement(false, '-1');
		const cover = element(element(plain), ordered, scripted);
		const uncover = coverByHand(cover);
		expect(cover.getAttribute('aria-hidden')).toBe('true');
		expect([plain, ordered, scripted].map((control) => control.tabIndex)).toEqual([-1, -1, -1]);
		expect(cover.inert).toBe(false);
		uncover();
		expect(cover.getAttribute('aria-hidden')).toBeNull();
		expect(plain.getAttribute('tabindex')).toBeNull();
		expect(ordered.getAttribute('tabindex')).toBe('2');
		expect(scripted.getAttribute('tabindex')).toBe('-1');
	});

	it('gives back the aria-hidden the element had', () => {
		const cover = element(button());
		cover.setAttribute('aria-hidden', 'false');
		coverByHand(cover)();
		expect(cover.getAttribute('aria-hidden')).toBe('false');
	});

	it('changes nothing while off', () => {
		const control = button();
		const cover = element(control);
		expect(inertWhile(false, false)(cover as unknown as HTMLElement)).toBeUndefined();
		expect(cover.getAttribute('aria-hidden')).toBeNull();
		expect(control.tabIndex).toBe(0);
		expect(observers.size).toBe(0);
	});

	it('takes a control that shows while covered out of the Tab order too, until uncovered', () => {
		const list = element();
		const cover = element(list);
		const uncover = coverByHand(cover);
		const shown = button();
		const inside = button();
		add(list, shown);
		add(cover, element(inside));
		expect([shown.tabIndex, inside.tabIndex]).toEqual([-1, -1]);
		uncover();
		expect([shown.tabIndex, inside.tabIndex]).toEqual([0, 0]);
		const later = button();
		add(list, later);
		expect(later.tabIndex).toBe(0);
	});

	it('gives a control two covers hold back only once neither does, in either order', () => {
		const control = button();
		const inner = element(control);
		const outer = element(inner);

		const uncoverOuter = coverByHand(outer);
		const uncoverInner = coverByHand(inner);
		uncoverOuter();
		expect(control.tabIndex).toBe(-1);
		uncoverInner();
		expect(control.tabIndex).toBe(0);

		const innerFirst = coverByHand(inner);
		const outerLast = coverByHand(outer);
		innerFirst();
		expect(control.tabIndex).toBe(-1);
		outerLast();
		expect(control.tabIndex).toBe(0);
	});
});
