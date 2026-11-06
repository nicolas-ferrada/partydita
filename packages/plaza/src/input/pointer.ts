// Taps on an element, from its pointers: a mouse's main button, a finger or a pen alike.
import { createTapTracker } from './tap';

/**
 * Calls `onTap` with the page coordinates (clientX, clientY) of each tap on `element`. Returns a
 * function that stops listening.
 */
export function watchTaps(element: HTMLElement, onTap: (x: number, y: number) => void): () => void {
	const taps = createTapTracker();
	const onDown = (event: PointerEvent): void => {
		// One finger at a time: a second one is a pinch, not a tap.
		if (!event.isPrimary || event.button !== 0) return;
		taps.down(event.pointerId, event.clientX, event.clientY, event.timeStamp);
	};
	const onMove = (event: PointerEvent): void => {
		taps.move(event.pointerId, event.clientX, event.clientY);
	};
	const onUp = (event: PointerEvent): void => {
		if (taps.up(event.pointerId, event.clientX, event.clientY, event.timeStamp))
			onTap(event.clientX, event.clientY);
	};
	const onCancel = (): void => taps.cancel();
	element.addEventListener('pointerdown', onDown);
	element.addEventListener('pointermove', onMove);
	element.addEventListener('pointerup', onUp);
	element.addEventListener('pointercancel', onCancel);
	return () => {
		element.removeEventListener('pointerdown', onDown);
		element.removeEventListener('pointermove', onMove);
		element.removeEventListener('pointerup', onUp);
		element.removeEventListener('pointercancel', onCancel);
	};
}
