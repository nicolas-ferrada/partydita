// What the walks run in the page, through the browser's debugging protocol, so the page's CSP
// doesn't apply: installed once a state has settled, it knows the page's controls by keys that stay
// theirs while the page lives, and reads what the keyboard's focus, a simulated controller and a
// zoomed screen show of them. Playwright runs its source in the page, so it's self-contained, and
// the tools are typed without the DOM, so the page's globals are typed here as far as they're used.

/** A control as the report names it. */
export interface Control {
	/** Its own while the page lives. A radio group's radios share one: Tab stops once in a group. */
	readonly key: string;
	/** What it is, as the report lists it, such as `button.gear "Settings"`. */
	readonly what: string;
}

/** Where Tab took the focus, and how the stop before it looks now it's left. */
export interface TabReading {
	/** The control with the focus, or null where the focus is on no element of the page's. */
	readonly stop: Stop | null;
	/** The stop before it, as it looks with the focus gone, if it's still on the page. */
	readonly left: { readonly key: string; readonly looks: string } | null;
}

/** A control with the keyboard's focus, as it shows. */
export interface Stop extends Control {
	/** Whether any of it shows, once the browser has scrolled it into sight. */
	readonly onScreen: boolean;
	/** What lies over the middle of what shows of it, if anything else does. */
	readonly coveredBy: string | null;
	/** How it, its pseudo-elements, its parents and its labels look: what draws a focus indicator. */
	readonly looks: string;
}

/** The page zoomed in: how much wider than the screen it is, and what can't show whole. */
export interface ZoomReading {
	/** In CSS pixels: 0 where it fits. */
	readonly wider: number;
	/** The elements furthest out past the screen's right edge, where it's wider. */
	readonly sticking: readonly string[];
	/** The controls that, scrolled into sight, still show cut or under something else. */
	readonly notWhole: readonly { readonly what: string; readonly why: string }[];
}

/** What sticks over the foot of what scrolls, as a lobby's Start bar, against what passes under it. */
export interface FootReading {
	/**
	 * The feet whose clear edges, where they draw nothing of their own around what they hold, take a
	 * press meant for what shows through them, each with the edge, as `div.bar at its top edge`.
	 */
	readonly pressed: readonly string[];
	/** What a foot covers once what it sticks over has scrolled to its end, as `what under foot`. */
	readonly covered: readonly string[];
	/** What scrolls under a foot, as `div.panel by 40 px under div.bar`, which may not fit. */
	readonly scrolls: readonly string[];
}

/** The layers over the screen, and where the focus is. */
export interface LayerReading {
	/** How many dialogs show. */
	readonly layers: number;
	/** Whether the element that had the focus as the state settled still shows. */
	readonly settledShows: boolean;
	/** Whether the focus is on the element given, as what opened the top layer. */
	readonly onOpener: boolean;
	/** Whether the focus is where it was as the state settled. */
	readonly onSettled: boolean;
	/** Where the focus is. */
	readonly focus: string;
}

/** A gamepad button the walks press, as the standard mapping names them. */
export type PadButton = 'up' | 'down' | 'left' | 'right' | 'a' | 'b';

/** What the walker offers, once installed. */
export interface Walker {
	/** Keeps the focus and the layers as the state settled, and says where the focus is. */
	remember(): string;
	/** Puts the focus back where it was as the state settled. */
	restore(): void;
	/** The enabled controls on the page. */
	controls(): Control[];
	/** Where the focus is after a Tab, once what moves for it has stopped. */
	tab(): Promise<TabReading>;
	/**
	 * Walks the d-pad from where the focus settled, from every control it finds, until it has
	 * pressed `budget` times or found nothing new: the controls it reached.
	 */
	pad(budget: number): Promise<Control[]>;
	/** Presses a button of the simulated gamepad once. */
	press(button: PadButton): Promise<void>;
	/** The layers over the screen, and where the focus is against `opener`. */
	layers(opener: unknown): LayerReading;
	/** An element as the report names it. */
	what(element: unknown): string;
	/** Waits until what moves for a change has stopped, and `frames` frames more. */
	calm(frames: number): Promise<void>;
	/** The animations that run, as the report names them. */
	moving(): string[];
	/** Reads the page as it shows zoomed in. */
	zoom(): ZoomReading;
	/**
	 * Reads each foot stuck over what scrolls: its clear edges as they are, how far what it sticks
	 * over scrolls, then what it covers with that scrolled to its end, which goes back where it was
	 * after.
	 */
	foot(): Promise<FootReading>;
}

// The page's globals, as far as the walker uses them.
interface Box {
	readonly left: number;
	readonly top: number;
	readonly right: number;
	readonly bottom: number;
}

interface Style {
	readonly position: string;
	readonly bottom: string;
	readonly backgroundColor: string;
	readonly backgroundImage: string;
	readonly transform: string;
	readonly overflowX: string;
	readonly overflowY: string;
	readonly pointerEvents: string;
	readonly outlineStyle: string;
	readonly outlineWidth: string;
	readonly outlineColor: string;
	readonly outlineOffset: string;
	readonly zoom: string;
	getPropertyValue(property: string): string;
}

interface El {
	readonly tagName: string;
	readonly id: string;
	readonly type?: string;
	readonly name?: string;
	readonly classList: Iterable<string>;
	readonly textContent: string | null;
	readonly parentElement: El | null;
	readonly children: Iterable<El>;
	readonly nextElementSibling: El | null;
	readonly labels?: Iterable<El> | null;
	readonly isConnected: boolean;
	readonly clientLeft: number;
	readonly clientTop: number;
	readonly clientWidth: number;
	readonly clientHeight: number;
	readonly scrollWidth: number;
	readonly scrollHeight: number;
	scrollTop: number;
	getAttribute(name: string): string | null;
	matches(selector: string): boolean;
	closest(selector: string): El | null;
	querySelectorAll(selector: string): Iterable<El>;
	contains(other: El | null): boolean;
	getBoundingClientRect(): Box;
	checkVisibility(options: object): boolean;
	focus(): void;
	blur(): void;
	scrollIntoView(options: object): void;
}

interface Timing {
	readonly endTime?: number;
	readonly localTime?: number | null;
	readonly iterations?: number;
}

interface Animation {
	readonly playState: string;
	readonly finished: Promise<unknown>;
	readonly animationName?: string;
	readonly transitionProperty?: string;
	readonly effect: {
		readonly target?: El | null;
		readonly pseudoElement?: string | null;
		getComputedTiming(): Timing;
	} | null;
}

interface Pad {
	readonly id: string;
	readonly index: number;
	readonly connected: boolean;
	readonly mapping: string;
	readonly timestamp: number;
	readonly axes: readonly number[];
	readonly buttons: { pressed: boolean; touched: boolean; value: number }[];
}

interface WalkGlobals {
	a11yWalk?: Walker;
	/** The simulated gamepad, which the page's `getGamepads` gives while it's here. */
	a11yPad?: Pad | undefined;
	readonly document: {
		readonly activeElement: El | null;
		readonly body: El;
		readonly documentElement: El;
		readonly scrollingElement: El | null;
		querySelectorAll(selector: string): Iterable<El>;
		elementFromPoint(x: number, y: number): El | null;
		getAnimations(): Animation[];
	};
	readonly innerWidth: number;
	readonly innerHeight: number;
	getComputedStyle(element: El, pseudo?: string): Style;
	requestAnimationFrame(run: () => void): number;
	setTimeout(run: () => void, ms: number): number;
	dispatchEvent(event: unknown): boolean;
	readonly Event: new (type: string) => unknown;
}

/** Installs the walker in the page, once: it's then `globalThis.a11yWalk`. */
export function installWalker(): void {
	const page = globalThis as unknown as WalkGlobals;
	if (page.a11yWalk) return;
	const { document } = page;

	// What can take the keyboard's focus or a press: the native controls, anything given a place in
	// the Tab order, and what the ARIA roles of controls name.
	const CONTROLS = [
		'a[href]',
		'button',
		'input:not([type="hidden"])',
		'select',
		'textarea',
		'summary',
		'[tabindex]',
		'[contenteditable]:not([contenteditable="false"])',
		...[
			'button',
			'link',
			'checkbox',
			'switch',
			'radio',
			'tab',
			'menuitem',
			'menuitemcheckbox',
			'menuitemradio',
			'option',
			'slider',
			'spinbutton',
			'textbox',
			'searchbox',
			'combobox',
			'treeitem',
		].map((role) => `[role="${role}"]`),
	].join(', ');
	const LAYERS = '[role="dialog"], [role="alertdialog"], dialog[open]';
	// What the player places on the screen where they choose, covering what they put it over, as the
	// secret card in streamer mode.
	const PLACED = '.secret[role="group"]';
	// Where a control is found under something: its middle, and a quarter in from its corners.
	const POINTS = [
		[0.5, 0.5],
		[0.25, 0.25],
		[0.75, 0.25],
		[0.25, 0.75],
		[0.75, 0.75],
	] as const;
	// What draws a focus indicator, besides the outline, which is read on its own: a ring may also be
	// a pseudo-element that shows only with the focus.
	const LOOKS = [
		'display',
		'visibility',
		'box-shadow',
		'border-top-color',
		'border-right-color',
		'border-bottom-color',
		'border-left-color',
		'border-top-width',
		'border-bottom-width',
		'background-color',
		'background-image',
		'color',
		'text-decoration-line',
		'opacity',
		'transform',
		'scale',
		'filter',
	];
	// An animation ending sooner than this, in its own time, is waited for: a ring fading in, a
	// dialog sliding out. A longer one, as a timer's bar, isn't what a change moves.
	const SHORT_MS = 1_000;
	// The longest the walker waits for one, as it plays faster than written.
	const CALM_TIMEOUT_MS = 500;
	// A rounding's worth of CSS pixels.
	const EPSILON = 1;
	// The standard mapping's buttons: https://w3c.github.io/gamepad/#remapping.
	const BUTTONS: Readonly<Record<PadButton, number>> = {
		a: 0,
		b: 1,
		up: 12,
		down: 13,
		left: 14,
		right: 15,
	};
	// The order the d-pad's walk tries them in: down and right come on new controls first.
	const DIRECTIONS: readonly PadButton[] = ['down', 'right', 'up', 'left'];

	const ids = new WeakMap<El, number>();
	let nextId = 1;
	let settled: El | null = null;
	let previous: El | null = null;
	let held: PadButton | null = null;

	const frame = () => new Promise<void>((done) => page.requestAnimationFrame(done));
	const wait = (ms: number) => new Promise<void>((done) => page.setTimeout(done, ms));
	const style = (element: El, pseudo?: string) => page.getComputedStyle(element, pseudo);
	const isElement = (element: El | null): element is El =>
		element !== null && element !== document.body && element !== document.documentElement;

	function keyOf(element: El): string {
		// Tab stops once in a radio group, and the arrows go through it.
		if (element.tagName === 'INPUT' && element.type === 'radio' && element.name) {
			return `radio:${element.name}`;
		}
		let id = ids.get(element);
		if (id === undefined) {
			id = nextId++;
			ids.set(element, id);
		}
		return `#${id}`;
	}

	function describe(element: El | null | undefined): string {
		if (!element) return 'nothing';
		const tag = element.tagName.toLowerCase();
		const type = tag === 'input' ? `[type=${element.type}]` : '';
		const role = element.getAttribute('role');
		const classes = [...element.classList]
			.filter((name) => !name.startsWith('svelte-'))
			.slice(0, 2)
			.map((name) => `.${name}`)
			.join('');
		const said = (element.getAttribute('aria-label') ?? element.textContent ?? '')
			.replace(/\s+/g, ' ')
			.trim();
		const text = said.length > 40 ? `${said.slice(0, 39)}…` : said;
		return `${tag}${element.id ? `#${element.id}` : ''}${type}${role ? `[role=${role}]` : ''}${classes}${text ? ` "${text}"` : ''}`;
	}

	function isControl(element: El): boolean {
		return (
			!element.matches(':disabled') &&
			element.getAttribute('tabindex') !== '-1' &&
			element.closest('[inert], [aria-hidden="true"]') === null &&
			element.checkVisibility({ visibilityProperty: true, contentVisibilityAuto: true })
		);
	}

	function controls(): El[] {
		return [...document.querySelectorAll(CONTROLS)].filter(isControl);
	}

	const asControl = (element: El): Control => ({ key: keyOf(element), what: describe(element) });

	/**
	 * The zoom an element is drawn at, its ancestors' included, as the page's on a big screen: its
	 * inner size is in its own pixels, and its box on the screen in the screen's.
	 */
	function zoomOf(element: El): number {
		let zoom = 1;
		for (let at: El | null = element; at; at = at.parentElement) {
			const own = Number.parseFloat(style(at).zoom);
			if (Number.isFinite(own) && own > 0) zoom *= own;
		}
		return zoom;
	}

	/**
	 * What shows of an element: its box within the screen, unless `onScreen` is false, and within
	 * each part around it that cuts what overflows it. A part cuts what lies in it only where the
	 * element's place goes through it: one fixed to the screen lies in none, and one placed
	 * absolutely skips the parts not placed.
	 */
	function shown(element: El, onScreen = true): Box {
		const box = element.getBoundingClientRect();
		let left = onScreen ? Math.max(box.left, 0) : box.left;
		let top = onScreen ? Math.max(box.top, 0) : box.top;
		let right = onScreen ? Math.min(box.right, page.innerWidth) : box.right;
		let bottom = onScreen ? Math.min(box.bottom, page.innerHeight) : box.bottom;
		let position = style(element).position;
		for (let at = element.parentElement; at && at !== document.documentElement;) {
			if (position === 'fixed') break;
			const around = style(at);
			const placed = around.position !== 'static' || around.transform !== 'none';
			if (position !== 'absolute' || placed) {
				const edge = at.getBoundingClientRect();
				const zoom = zoomOf(at);
				const inner = {
					left: edge.left + at.clientLeft * zoom,
					top: edge.top + at.clientTop * zoom,
					right: edge.left + (at.clientLeft + at.clientWidth) * zoom,
					bottom: edge.top + (at.clientTop + at.clientHeight) * zoom,
				};
				if (around.overflowX !== 'visible') {
					left = Math.max(left, inner.left);
					right = Math.min(right, inner.right);
				}
				if (around.overflowY !== 'visible') {
					top = Math.max(top, inner.top);
					bottom = Math.min(bottom, inner.bottom);
				}
				position = around.position;
			}
			at = at.parentElement;
		}
		return { left, top, right: Math.max(left, right), bottom: Math.max(top, bottom) };
	}

	/**
	 * What lies over a point of the element, if anything else does: a part of itself, its label and
	 * a part around it don't count, as one that takes no pointer isn't found at its own points; nor
	 * does what the player places, which `hidden` judges.
	 */
	function over(element: El, x: number, y: number): string | null {
		const hit = document.elementFromPoint(x, y);
		if (hit === null) return 'nothing';
		if (element.contains(hit) || hit.contains(element)) return null;
		for (const label of element.labels ?? []) if (label.contains(hit)) return null;
		if (hit.closest(PLACED) !== null) return null;
		return describe(hit);
	}

	/**
	 * What the player places, where a control's `box` lies under it whole, at its middle and at the
	 * points a quarter in from its corners: WCAG judges what the player moves, as the secret card,
	 * only where it hides a control whole, at the place it first shows. Its own controls aren't under
	 * it.
	 */
	function hidden(control: El, box: Box): string | null {
		if (control.closest(PLACED) !== null) return null;
		const width = box.right - box.left;
		const height = box.bottom - box.top;
		let placed: El | null = null;
		for (const [x, y] of POINTS) {
			const hit = document.elementFromPoint(box.left + width * x, box.top + height * y);
			const on = hit?.closest(PLACED) ?? null;
			if (on === null || (placed !== null && on !== placed)) return null;
			placed = on;
		}
		return placed === null ? null : describe(placed);
	}

	/** Whether a color the page computed is none at all. */
	const isClear = (color: string) => /^rgba\(.*,\s*0\)$/.test(color) || color === 'transparent';

	/** What sticks over the foot of what scrolls, as a lobby's Start bar, and shows. */
	function feet(): El[] {
		return [...document.querySelectorAll('body *')].filter((element) => {
			const look = style(element);
			if (look.position !== 'sticky' || look.bottom === 'auto') return false;
			const box = element.getBoundingClientRect();
			return (
				box.bottom - box.top > EPSILON && element.checkVisibility({ visibilityProperty: true })
			);
		});
	}

	/**
	 * What a foot sticks in as what scrolls: its nearest part that clips what overflows it, scrolled
	 * or not, as a sticky element's is, or the page's.
	 */
	function scrollerOf(foot: El): El {
		for (let at = foot.parentElement; at; at = at.parentElement) {
			const overflow = style(at).overflowY;
			if (overflow !== 'visible' && overflow !== 'clip') return at;
		}
		return document.scrollingElement ?? document.documentElement;
	}

	/**
	 * Where a foot draws nothing of its own around what it holds, as it shows: the middle of the band
	 * between its box and what it holds, above and below. None where it paints a background.
	 */
	function clearEdges(foot: El): { edge: string; x: number; y: number }[] {
		const look = style(foot);
		if (look.backgroundImage !== 'none' || !isClear(look.backgroundColor)) return [];
		const held = [...foot.children]
			.map((child) => child.getBoundingClientRect())
			.filter((inner) => inner.bottom > inner.top);
		if (held.length === 0) return [];
		const box = shown(foot);
		const x = (box.left + box.right) / 2;
		const bands = [
			{ edge: 'top', from: box.top, to: Math.min(...held.map((inner) => inner.top)) },
			{ edge: 'bottom', from: Math.max(...held.map((inner) => inner.bottom)), to: box.bottom },
		];
		return bands
			.filter(({ from, to }) => to - from > EPSILON)
			.map(({ edge, from, to }) => ({ edge, x, y: (from + to) / 2 }));
	}

	/**
	 * What of `scroller`'s content shows under `foot`, the outermost of it: out of the foot and not
	 * around it, nor in what sticks or is fixed apart from what scrolls.
	 */
	function under(foot: El, scroller: El): string[] {
		const box = foot.getBoundingClientRect();
		const all = [...scroller.querySelectorAll('*')];
		const apart = all.filter((element) => /^(fixed|sticky)$/.test(style(element).position));
		const crosses = (element: El): boolean => {
			if (foot.contains(element) || element.contains(foot)) return false;
			if (apart.some((part) => part.contains(element))) return false;
			if (!element.checkVisibility({ visibilityProperty: true, opacityProperty: true })) {
				return false;
			}
			const seen = shown(element);
			return (
				seen.right - seen.left > EPSILON &&
				seen.bottom - seen.top > EPSILON &&
				seen.bottom > box.top + EPSILON &&
				seen.top < box.bottom - EPSILON &&
				seen.right > box.left + EPSILON &&
				seen.left < box.right - EPSILON
			);
		};
		const known = new Map<El, boolean>();
		const crossing = (element: El): boolean => {
			const was = known.get(element);
			if (was !== undefined) return was;
			const now = crosses(element);
			known.set(element, now);
			return now;
		};
		return all
			.filter((element) => crossing(element))
			.filter((element) => !(element.parentElement && crossing(element.parentElement)))
			.map((element) => `${describe(element)} under ${describe(foot)}`);
	}

	function outlineOf(look: Style): string {
		const transparent = isClear(look.outlineColor);
		if (look.outlineStyle === 'none' || parseFloat(look.outlineWidth) === 0 || transparent) {
			return 'none';
		}
		return `${look.outlineWidth} ${look.outlineStyle} ${look.outlineColor} ${look.outlineOffset}`;
	}

	function lookOf(element: El): string {
		return ['', '::before', '::after']
			.map((pseudo) => {
				const look = style(element, pseudo || undefined);
				return [outlineOf(look), ...LOOKS.map((name) => look.getPropertyValue(name))].join(';');
			})
			.join('/');
	}

	/** How a control looks, with what around it may show its focus. */
	function looksOf(element: El): string {
		const parent = element.parentElement;
		const parts = [
			element,
			parent,
			parent?.parentElement ?? null,
			...(element.labels ?? []),
			// A switch drawn beside a hidden checkbox.
			element.tagName === 'INPUT' ? element.nextElementSibling : null,
		];
		return parts
			.filter((part): part is El => part !== null && part !== document.body)
			.map(lookOf)
			.join('|');
	}

	async function calm(frames: number): Promise<void> {
		const ending = document.getAnimations().filter((animation) => {
			if (animation.playState !== 'running') return false;
			const timing = animation.effect?.getComputedTiming();
			if (!timing || timing.iterations === Infinity) return false;
			return (timing.endTime ?? 0) - (timing.localTime ?? 0) <= SHORT_MS;
		});
		if (ending.length > 0) {
			await Promise.race([
				Promise.all(ending.map((animation) => animation.finished.catch(() => {}))),
				wait(CALM_TIMEOUT_MS),
			]);
		}
		for (let count = 0; count < frames; count += 1) await frame();
	}

	function connect(): Pad {
		if (page.a11yPad) return page.a11yPad;
		const pad: Pad = {
			id: 'Accessibility check (STANDARD GAMEPAD)',
			index: 0,
			connected: true,
			mapping: 'standard',
			timestamp: 0,
			axes: [0, 0, 0, 0],
			buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })),
		};
		page.a11yPad = pad;
		page.dispatchEvent(new page.Event('gamepadconnected'));
		return pad;
	}

	function hold(pad: Pad, button: PadButton | null): void {
		if (held !== null) Object.assign(pad.buttons[BUTTONS[held]]!, { pressed: false, value: 0 });
		if (button !== null) Object.assign(pad.buttons[BUTTONS[button]]!, { pressed: true, value: 1 });
		held = button;
	}

	/**
	 * Holds a button for one frame. The page reads the gamepad on each frame, its reading asked for
	 * before this one, so it has acted on the press once the frame comes. The same button again
	 * needs a frame let go first, or it would count as held on.
	 */
	async function pressOnce(pad: Pad, button: PadButton): Promise<void> {
		if (held === button) {
			hold(pad, null);
			await frame();
		}
		hold(pad, button);
		await frame();
	}

	async function letGo(): Promise<void> {
		const pad = page.a11yPad;
		if (!pad) return;
		hold(pad, null);
		await frame();
		page.a11yPad = undefined;
		page.dispatchEvent(new page.Event('gamepaddisconnected'));
	}

	function goTo(element: El | null): void {
		if (element?.isConnected) element.focus();
		else if (isElement(document.activeElement)) document.activeElement.blur();
	}

	page.a11yWalk = {
		remember() {
			const active = document.activeElement;
			settled = isElement(active) ? active : null;
			return describe(settled);
		},
		restore() {
			goTo(settled);
		},
		controls() {
			return controls().map(asControl);
		},
		async tab() {
			await calm(0);
			const active = document.activeElement;
			const left =
				previous !== null && previous !== active && previous.isConnected
					? { key: keyOf(previous), looks: looksOf(previous) }
					: null;
			previous = isElement(active) ? active : null;
			if (previous === null) return { stop: null, left };
			const box = shown(previous);
			const onScreen = box.right > box.left && box.bottom > box.top;
			return {
				stop: {
					...asControl(previous),
					onScreen,
					coveredBy: onScreen
						? (over(previous, (box.left + box.right) / 2, (box.top + box.bottom) / 2) ??
							hidden(previous, box))
						: null,
					looks: looksOf(previous),
				},
				left,
			};
		},
		async pad(budget) {
			const pad = connect();
			const reached = new Map<string, El>();
			// From where the focus settled: a press with no control focused comes in from the edge.
			// Each radio of a group is walked from, since the d-pad goes through them one by one, but
			// after every control first found, which more likely leads somewhere new.
			const fresh: (El | null)[] = [settled];
			const again: El[] = [];
			const visited = new Set<El | null>(fresh);
			// A control that has the focus as the state settles is where the d-pad starts, reached.
			if (settled !== null && isControl(settled)) {
				reached.set(keyOf(settled), settled);
			}
			let presses = 0;
			// Every control found is walked from, the wanted ones all found or not, within the budget,
			// so that a press that lands on a control Tab never reaches is found too.
			while ((fresh.length > 0 || again.length > 0) && presses < budget) {
				const from = (fresh.length > 0 ? fresh.shift() : again.shift()) ?? null;
				for (const direction of DIRECTIONS) {
					if (presses >= budget) break;
					goTo(from);
					await pressOnce(pad, direction);
					presses += 1;
					const now = document.activeElement;
					if (!isElement(now) || visited.has(now)) continue;
					const key = keyOf(now);
					visited.add(now);
					if (reached.has(key)) {
						again.push(now);
					} else {
						reached.set(key, now);
						fresh.push(now);
					}
				}
			}
			await letGo();
			return [...reached.values()].map(asControl);
		},
		async press(button) {
			await pressOnce(connect(), button);
			await letGo();
		},
		layers(given) {
			const active = document.activeElement;
			const focus = isElement(active) ? active : null;
			const opener = given as El;
			// What opened the layer may be drawn anew as it closes: the same control, by its look.
			const onOpener =
				focus !== null &&
				(focus === opener || (!opener.isConnected && describe(focus) === describe(opener)));
			return {
				layers: [...document.querySelectorAll(LAYERS)].filter((layer) =>
					layer.checkVisibility({ visibilityProperty: true }),
				).length,
				settledShows:
					settled !== null &&
					settled.isConnected &&
					settled.closest('[inert]') === null &&
					settled.checkVisibility({ visibilityProperty: true }),
				onOpener,
				onSettled: focus === settled,
				focus: describe(focus),
			};
		},
		what(element) {
			return describe(element as El | null);
		},
		calm,
		moving() {
			return document
				.getAnimations()
				.filter((animation) => animation.playState === 'running')
				.map((animation) => {
					const effect = animation.effect;
					const what = `${describe(effect?.target)}${effect?.pseudoElement ?? ''}`;
					const name = animation.animationName ?? animation.transitionProperty ?? 'scripted';
					return `${what} (${name})`;
				});
		},
		zoom() {
			const root = document.documentElement;
			const width = root.clientWidth;
			const wider = Math.max(root.scrollWidth, document.body.scrollWidth) - width;
			const out: { what: string; by: number }[] = [];
			if (wider > EPSILON) {
				// The outermost elements past the edge, furthest first: what a part around it cuts
				// doesn't widen the page, nor does one whose parent sticks out as far.
				const past = (element: El) => shown(element, false).right - width;
				for (const element of document.querySelectorAll('body *')) {
					const by = past(element);
					if (by <= EPSILON || !element.checkVisibility({ visibilityProperty: true })) continue;
					const parent = element.parentElement;
					if (parent && parent !== document.body && past(parent) >= by - EPSILON) continue;
					out.push({ what: describe(element), by: Math.round(by) });
				}
			}
			const sticking = out.sort((a, b) => b.by - a.by).map(({ what, by }) => `${what} by ${by} px`);
			const notWhole: { what: string; why: string }[] = [];
			for (const control of controls()) {
				control.scrollIntoView({ block: 'nearest', inline: 'nearest' });
				const box = control.getBoundingClientRect();
				const seen = shown(control);
				const cut =
					seen.left > box.left + EPSILON ||
					seen.top > box.top + EPSILON ||
					seen.right < box.right - EPSILON ||
					seen.bottom < box.bottom - EPSILON;
				if (cut) {
					notWhole.push({ what: describe(control), why: 'cut' });
					continue;
				}
				// One that takes no pointer can't be found at its points.
				if (style(control).pointerEvents === 'none') continue;
				const width = box.right - box.left;
				const height = box.bottom - box.top;
				let by: string | null = null;
				for (const [x, y] of POINTS) {
					by = over(control, box.left + width * x, box.top + height * y);
					if (by !== null) break;
				}
				by ??= hidden(control, box);
				if (by !== null) notWhole.push({ what: describe(control), why: `under ${by}` });
			}
			return { wider: Math.max(0, Math.round(wider)), sticking, notWhole };
		},
		async foot() {
			const pressed: string[] = [];
			const covered: string[] = [];
			const scrolls: string[] = [];
			for (const foot of feet()) {
				for (const { edge, x, y } of clearEdges(foot)) {
					if (document.elementFromPoint(x, y) === foot) {
						pressed.push(`${describe(foot)} at its ${edge} edge`);
					}
				}
				const scroller = scrollerOf(foot);
				const by = scroller.scrollHeight - scroller.clientHeight;
				if (by > EPSILON) {
					scrolls.push(`${describe(scroller)} by ${Math.round(by)} px under ${describe(foot)}`);
				}
				const was = scroller.scrollTop;
				scroller.scrollTop = scroller.scrollHeight;
				await calm(2);
				covered.push(...under(foot, scroller));
				scroller.scrollTop = was;
				await calm(1);
			}
			return { pressed, covered, scrolls };
		},
	};
}
