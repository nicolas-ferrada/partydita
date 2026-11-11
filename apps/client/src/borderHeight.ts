// The height of an element's border box, from the browser's resize observer as it lays the page out,
// never measured as the element mounts, which would hold the first screen's task to lay the whole
// page out then. Where the observer's entry has no border box, as in Safari before 15.4, the box is
// read from the element in the same callback, when the page is laid out already.
import type { Attachment } from 'svelte/attachments';

/** Calls `set` with the element's border-box height, as it first lays out and on every change. */
export function borderHeight(set: (height: number) => void): Attachment<HTMLElement> {
	return (element) => {
		const observer = new ResizeObserver(([entry]) => {
			if (entry === undefined) return;
			set(entry.borderBoxSize?.[0]?.blockSize ?? element.getBoundingClientRect().height);
		});
		observer.observe(element);
		return () => observer.disconnect();
	};
}
