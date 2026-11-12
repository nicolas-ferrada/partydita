// Every menu and dialog the player opens from the plaza in the room, as the check opens and closes
// each one by the keyboard: found by its English name or the app's marks, opened with Enter, and
// closed with Escape.
import type { Page } from 'playwright-core';
import { TIMEOUT_MS } from './session.ts';

/** The room's panel. */
const ROOM_PANEL = '.rooms section.panel';
/** A menu or a dialog over the screen, and one still loading what it shows. */
const LAYERS = ':is([role="dialog"], [role="alertdialog"])';
const BUSY = `${LAYERS}[aria-busy="true"]`;

/** Waits until `check` holds, asking every 50 ms. */
async function until(check: () => Promise<boolean>, what: string): Promise<void> {
	const end = Date.now() + TIMEOUT_MS;
	while (!(await check())) {
		if (Date.now() > end) throw new Error(`Timed out waiting for ${what}`);
		await new Promise((resolve) => setTimeout(resolve, 50));
	}
}

const layers = (page: Page): Promise<number> => page.locator(LAYERS).count();

/** Presses what opens a layer, and waits until it shows, done loading. */
async function openLayer(page: Page, press: () => Promise<void>, what: string): Promise<void> {
	const before = await layers(page);
	await press();
	await until(
		async () => (await layers(page)) > before && (await page.locator(BUSY).count()) === 0,
		what,
	);
}

/** Closes the top layer with Escape, and waits until it's gone. */
async function closeLayer(page: Page, what: string): Promise<void> {
	const before = await layers(page);
	await page.keyboard.press('Escape');
	await until(async () => (await layers(page)) < before, `${what} to close`);
}

/** A menu the player opens from the plaza, and how. */
export interface Menu {
	readonly name: string;
	/** Opens it, and closes it, leaving the screen as it was. */
	readonly run: (page: Page) => Promise<void>;
}

const pressing = (page: Page, selector: string) => () =>
	page.locator(selector).first().press('Enter');

/** A setting's row in the settings, by the end of its id. */
const settingRow = (page: Page, which: string) => page.locator(`${LAYERS} [id$="-${which}"]`);

/**
 * Opens a setting's choices from its row, in the settings' place, waits until they show, and goes
 * back with Escape, until its row shows again.
 */
async function stepInAndBack(page: Page, which: string): Promise<void> {
	await settingRow(page, which).press('Enter');
	await until(async () => (await settingRow(page, which).count()) === 0, `the ${which} choices`);
	await page.keyboard.press('Escape');
	await until(async () => (await settingRow(page, which).count()) === 1, `the settings again`);
}

/** Every menu and dialog the player opens from the plaza in the room. */
export const MENUS: readonly Menu[] = [
	{
		name: 'Settings',
		run: async (page) => {
			await openLayer(page, pressing(page, 'main .gear'), 'the settings');
			for (const which of ['language', 'sound', 'graphics', 'streamer']) {
				await stepInAndBack(page, which);
			}
			await closeLayer(page, 'the settings');
		},
	},
	{
		name: 'Your profile',
		run: async (page) => {
			await openLayer(page, pressing(page, 'main .player button'), 'your profile');
			await closeLayer(page, 'your profile');
		},
	},
	{
		name: 'Your account',
		run: async (page) => {
			await openLayer(page, pressing(page, 'main .player button'), 'your profile');
			await openLayer(
				page,
				() => page.getByRole('button', { name: 'Edit your account' }).press('Enter'),
				'your account',
			);
			await closeLayer(page, 'your account');
			await closeLayer(page, 'your profile');
		},
	},
	{
		name: "A member's card",
		run: async (page) => {
			// Unfolded, if it isn't, to reach the member, and left as it was.
			const toggle = page.locator(`${ROOM_PANEL} button.toggle`);
			const folded = (await toggle.getAttribute('aria-expanded')) === 'false';
			if (folded) await toggle.press('Enter');
			const member = page.locator(`${ROOM_PANEL} button.member`, { hasText: 'Other' });
			await openLayer(page, () => member.press('Enter'), "a member's card");
			await closeLayer(page, "a member's card");
			if (folded) await toggle.press('Enter');
		},
	},
	{
		name: "The room's QR code",
		run: async (page) => {
			await openLayer(
				page,
				() => page.locator(ROOM_PANEL).getByRole('button', { name: 'QR code' }).press('Enter'),
				"the room's QR code",
			);
			await closeLayer(page, "the room's QR code");
		},
	},
	{
		name: 'Leaving the room',
		run: async (page) => {
			await openLayer(
				page,
				() => page.locator(ROOM_PANEL).getByRole('button', { name: 'Leave' }).press('Enter'),
				'the leaving dialog',
			);
			await closeLayer(page, 'the leaving dialog');
		},
	},
];
