// How many of the screen's CSS pixels each of an element's own takes: the CSS zoom it's drawn at, as
// the page's root grows the interface on a big screen (`--ui-scale`). The browser lays an element out,
// and reads its sizes and scrolls, in its own pixels, but gives its box on the screen
// (`getBoundingClientRect`) and a pointer's place (`clientX`) in the screen's: what places an element
// from a box read off the screen divides by its zoom first, and a canvas draws at the screen's pixels
// it covers. Browsers drew zoom otherwise before it was standard, or not at all: the page grows only
// where it's drawn as the standard says.

/** The zoom `element` is drawn at, its ancestors' included: 1 where none. */
export function zoomOf(element: Element): number {
	// One a test fakes has no document.
	const view = element.ownerDocument?.defaultView;
	if (!view) return 1;
	let zoom = 1;
	for (let at: Element | null = element; at; at = at.parentElement) {
		const own = Number.parseFloat(view.getComputedStyle(at).zoom);
		if (Number.isFinite(own) && own > 0) zoom *= own;
	}
	return zoom;
}

// How far a box read off the screen may stand from the standard's, for its rounding.
const NEAR_PX = 0.5;

/**
 * Whether the browser draws CSS zoom as the standard says: an element zoomed in is laid out with its
 * lengths, its viewport units among them, grown by it, and its box on the screen says so. Asked of an
 * element of its own, unseen, for the moment it takes to read its box, which lays the page out.
 */
export function drawsZoom(document: Document): boolean {
	const view = document.defaultView;
	if (!view) return false;
	const probe = document.createElement('div');
	Object.assign(probe.style, {
		position: 'fixed',
		left: '10px',
		top: '10px',
		width: '10px',
		height: '10vh',
		zoom: '2',
		visibility: 'hidden',
		pointerEvents: 'none',
	});
	document.body.append(probe);
	try {
		const box = probe.getBoundingClientRect();
		const near = (value: number, standard: number) => Math.abs(value - standard) < NEAR_PX;
		return (
			near(box.left, 20) &&
			near(box.top, 20) &&
			near(box.width, 20) &&
			near(box.height, view.innerHeight * 0.2)
		);
	} finally {
		probe.remove();
	}
}
