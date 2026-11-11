// Copying a text from a browser: the browser's clipboard, and the older copy command where the
// clipboard refuses it or has none.
import type { TextClipboard } from '@partydita/core';
import type { Sharing } from './sheet';

/** The part of the page's document the older copy command uses. */
export interface CopyDocument {
	readonly body: Pick<HTMLElement, 'appendChild'> | null;
	readonly activeElement: Element | null;
	createElement(tagName: 'textarea'): HTMLTextAreaElement;
	execCommand(commandId: 'copy'): boolean;
}

/** The parts of the page that copying uses, so that tests can stand in for them. */
export interface CopyPage {
	readonly navigator: Pick<Sharing, 'clipboard'>;
	readonly document: CopyDocument;
}

/** Copying on the page that `page` returns, read only once it's used. */
export function createWebClipboard(page: () => CopyPage): TextClipboard {
	return {
		async copy(text) {
			try {
				const { navigator, document } = page();
				// A page outside a secure context, as over plain http on a local network, has none.
				if (navigator.clipboard) {
					try {
						await navigator.clipboard.writeText(text);
						return true;
					} catch {
						// Refused, as in a frame not allowed to write to it: the older command may still copy.
					}
				}
				return copyWithCommand(document, text);
			} catch {
				return false;
			}
		},
	};
}

/**
 * Copies `text` with the older copy command, from a hidden field it selects, and says whether it
 * did. The Discord platform copies the same way: a platform imports no other.
 */
function copyWithCommand(document: CopyDocument, text: string): boolean {
	try {
		const { body } = document;
		if (!body) return false;
		const field = document.createElement('textarea');
		field.value = text;
		// So that a phone opens no keyboard for it.
		field.readOnly = true;
		field.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:1px;opacity:0';
		const focused = document.activeElement;
		body.appendChild(field);
		try {
			field.select();
			// iOS ignores select().
			field.setSelectionRange(0, text.length);
			return document.execCommand('copy');
		} finally {
			field.remove();
			// Selecting the field takes the focus from the button pressed, which a keyboard or a
			// controller needs back.
			if (focused && 'focus' in focused && typeof focused.focus === 'function')
				focused.focus({ preventScroll: true });
		}
	} catch {
		return false;
	}
}
