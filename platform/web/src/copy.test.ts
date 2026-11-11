import { afterEach, describe, expect, it, vi } from 'vitest';
import { createWebClipboard, type CopyDocument, type CopyPage } from './copy';

const TEXT = 'Partydita · 4/5\nhttps://partydita.test/today/14';

/** A browser error, as the clipboard rejects with. */
function browserError(name: string): Error {
	const error = new Error(name);
	error.name = name;
	return error;
}

/** A text field as the page creates one, recording what's done to it. */
interface FakeField {
	value: string;
	readOnly: boolean;
	readonly style: { cssText: string };
	selected: boolean;
	select(): void;
	setSelectionRange(start: number, end: number): void;
	remove(): void;
}

/**
 * A page whose clipboard's writeText() settles as `writeText` does, and whose older copy command
 * answers as `command` does, each recording the text it copied. The clipboard is missing when
 * `writeText` is left out, as on a page outside a secure context. The focus starts on a button.
 */
function pageWith({
	writeText,
	command = () => true,
}: {
	writeText?: () => Promise<void>;
	command?: () => boolean;
}) {
	const written: string[] = [];
	const commanded: string[] = [];
	const inBody: FakeField[] = [];
	const button = { focused: 0, focus: () => (button.focused += 1) };
	let active: unknown = button;
	const document = {
		body: {
			appendChild: (field: FakeField) => {
				inBody.push(field);
				return field;
			},
		},
		get activeElement() {
			return active;
		},
		createElement: () => {
			const field: FakeField = {
				value: '',
				readOnly: false,
				style: { cssText: '' },
				selected: false,
				select: () => {
					field.selected = true;
					active = field;
				},
				setSelectionRange: () => {},
				remove: () => {
					inBody.splice(inBody.indexOf(field), 1);
					if (active === field) active = null;
				},
			};
			return field;
		},
		execCommand: (name: string) => {
			const field = inBody.find((each) => each.selected);
			if (name !== 'copy' || !field) return false;
			const copied = command();
			if (copied) commanded.push(field.value);
			return copied;
		},
	} as unknown as CopyDocument;
	const navigator: CopyPage['navigator'] = writeText
		? {
				clipboard: {
					writeText: (text: string) => {
						written.push(text);
						return writeText();
					},
				},
			}
		: {};
	let reads = 0;
	const clipboard = createWebClipboard(() => {
		reads += 1;
		return { navigator, document };
	});
	return { clipboard, written, commanded, inBody, button, reads: () => reads };
}

const done = () => Promise.resolve();
const refused = () => Promise.reject(browserError('NotAllowedError'));

describe('copying on the web', () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	it('reads nothing of the page until it’s used', () => {
		const { reads } = pageWith({ writeText: done });
		expect(reads()).toBe(0);
	});

	it('copies through the browser’s clipboard, without the older command', async () => {
		const { clipboard, written, commanded } = pageWith({ writeText: done });
		await expect(clipboard.copy(TEXT)).resolves.toBe(true);
		expect(written).toEqual([TEXT]);
		expect(commanded).toEqual([]);
	});

	it('asks the clipboard within the press, before anything is awaited', () => {
		const { clipboard, written } = pageWith({ writeText: done });
		void clipboard.copy(TEXT);
		expect(written).toEqual([TEXT]);
	});

	it('copies through the older command where the clipboard refuses it', async () => {
		const { clipboard, written, commanded } = pageWith({ writeText: refused });
		await expect(clipboard.copy(TEXT)).resolves.toBe(true);
		expect(written).toEqual([TEXT]);
		expect(commanded).toEqual([TEXT]);
	});

	it('copies through the older command, within the press, where the page has no clipboard', () => {
		const { clipboard, commanded } = pageWith({});
		void clipboard.copy(TEXT);
		expect(commanded).toEqual([TEXT]);
	});

	it('leaves no field behind, and gives the focus back to the button pressed', async () => {
		const { clipboard, inBody, button } = pageWith({});
		await expect(clipboard.copy(TEXT)).resolves.toBe(true);
		expect(inBody).toEqual([]);
		expect(button.focused).toBe(1);
	});

	it('fails, without rejecting, when the clipboard and the older command both refuse', async () => {
		const { clipboard } = pageWith({ writeText: refused, command: () => false });
		await expect(clipboard.copy(TEXT)).resolves.toBe(false);
	});

	it('fails, without rejecting, when the clipboard or the older command throws at once', async () => {
		const throws = () => {
			throw new TypeError('Illegal invocation');
		};
		const { clipboard, inBody } = pageWith({ writeText: throws, command: throws });
		await expect(clipboard.copy(TEXT)).resolves.toBe(false);
		expect(inBody).toEqual([]);
	});

	it('fails, without rejecting, where the page can’t be read', async () => {
		const clipboard = createWebClipboard(() => {
			throw new ReferenceError('window is not defined');
		});
		await expect(clipboard.copy(TEXT)).resolves.toBe(false);
	});

	it('logs nothing, whether it copies or not', async () => {
		const logs = (['log', 'info', 'warn', 'error', 'debug'] as const).map((method) =>
			vi.spyOn(console, method).mockImplementation(() => {}),
		);
		const throws = () => {
			throw new TypeError('Illegal invocation');
		};
		for (const page of [
			pageWith({ writeText: done }),
			pageWith({ writeText: refused }),
			pageWith({ writeText: refused, command: () => false }),
			pageWith({ writeText: throws, command: throws }),
		])
			await page.clipboard.copy(TEXT);
		for (const log of logs) expect(log).not.toHaveBeenCalled();
	});
});
