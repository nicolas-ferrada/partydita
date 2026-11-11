import { afterEach, describe, expect, it, vi } from 'vitest';
import { createDiscordClipboard, type CopyDocument, type CopyPage } from './copy';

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
 * A page whose older copy command answers as `command` does, and whose clipboard's writeText()
 * settles as `writeText` does, each recording the text it copied, in the order they were asked.
 * The clipboard is missing when `writeText` is left out. The focus starts on a button.
 */
function pageWith({
	command = () => true,
	writeText,
}: {
	command?: () => boolean;
	writeText?: () => Promise<void>;
}) {
	const asked: ('command' | 'clipboard')[] = [];
	const copied: string[] = [];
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
			asked.push('command');
			const field = inBody.find((each) => each.selected);
			if (name !== 'copy' || !field) return false;
			const done = command();
			if (done) copied.push(field.value);
			return done;
		},
	} as unknown as CopyDocument;
	const navigator: CopyPage['navigator'] = writeText
		? {
				clipboard: {
					writeText: (text: string) => {
						asked.push('clipboard');
						copied.push(text);
						return writeText();
					},
				},
			}
		: {};
	let reads = 0;
	const clipboard = createDiscordClipboard(() => {
		reads += 1;
		return { navigator, document };
	});
	return { clipboard, asked, copied, inBody, button, reads: () => reads };
}

const done = () => Promise.resolve();
const refused = () => Promise.reject(browserError('NotAllowedError'));

describe('copying inside Discord', () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	it('reads nothing of the page until it’s used', () => {
		const { reads } = pageWith({ writeText: done });
		expect(reads()).toBe(0);
	});

	// The Activity's frame blocks the browser's asynchronous clipboard.
	it('copies through the older command first, without the clipboard', async () => {
		const { clipboard, asked, copied } = pageWith({ writeText: refused });
		await expect(clipboard.copy(TEXT)).resolves.toBe(true);
		expect(asked).toEqual(['command']);
		expect(copied).toEqual([TEXT]);
	});

	it('copies within the press, before anything is awaited', () => {
		const { clipboard, copied } = pageWith({ writeText: refused });
		void clipboard.copy(TEXT);
		expect(copied).toEqual([TEXT]);
	});

	it('copies through the clipboard where the older command can’t', async () => {
		const { clipboard, asked, copied } = pageWith({ command: () => false, writeText: done });
		await expect(clipboard.copy(TEXT)).resolves.toBe(true);
		expect(asked).toEqual(['command', 'clipboard']);
		expect(copied).toEqual([TEXT]);
	});

	it('leaves no field behind, and gives the focus back to the button pressed', async () => {
		const { clipboard, inBody, button } = pageWith({});
		await expect(clipboard.copy(TEXT)).resolves.toBe(true);
		expect(inBody).toEqual([]);
		expect(button.focused).toBe(1);
	});

	it('fails, without rejecting, when the older command and the clipboard both refuse', async () => {
		const { clipboard } = pageWith({ command: () => false, writeText: refused });
		await expect(clipboard.copy(TEXT)).resolves.toBe(false);
	});

	it('fails, without rejecting, where the older command can’t and there’s no clipboard', async () => {
		const { clipboard } = pageWith({ command: () => false });
		await expect(clipboard.copy(TEXT)).resolves.toBe(false);
	});

	it('fails, without rejecting, when the older command or the clipboard throws at once', async () => {
		const throws = () => {
			throw new TypeError('Illegal invocation');
		};
		const { clipboard, inBody } = pageWith({ command: throws, writeText: throws });
		await expect(clipboard.copy(TEXT)).resolves.toBe(false);
		expect(inBody).toEqual([]);
	});

	it('fails, without rejecting, where the page can’t be read', async () => {
		const clipboard = createDiscordClipboard(() => {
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
			pageWith({}),
			pageWith({ command: () => false, writeText: done }),
			pageWith({ command: () => false, writeText: refused }),
			pageWith({ command: throws, writeText: throws }),
		])
			await page.clipboard.copy(TEXT);
		for (const log of logs) expect(log).not.toHaveBeenCalled();
	});
});
