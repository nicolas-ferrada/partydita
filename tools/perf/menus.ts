// Every menu and dialog the player opens from the plaza in the room, as the check opens and closes
// each one by the keyboard: found by its English name or the app's marks, opened with Enter, and
// closed with Escape. What the room's panel opens, it opens from the panel, which closes after it.
import type { Page } from 'playwright-core';
import { TIMEOUT_MS } from './session.ts';

/** The room's sheet, and its panel in it, under the room's head, which holds "Leave". */
const ROOM_SHEET = '[role="dialog"]:has(.panel)';
const ROOM_PANEL = `${ROOM_SHEET} .panel`;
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

/** Presses a button by its English name, the whole of it. */
const pressingNamed = (page: Page, name: string) => () =>
	page.getByRole('button', { name, exact: true }).first().press('Enter');

/**
 * Opens the room's panel from the room's chip, by its mark, since its name goes on with how many are
 * in the room, runs `step` over it, and closes it.
 */
export async function inRoomPanel(page: Page, step: () => Promise<void>): Promise<void> {
	const chip = () => page.locator('button.chip.room').first().press('Enter');
	await openLayer(page, chip, "the room's panel");
	await step();
	await closeLayer(page, "the room's panel");
}

/** Presses Profile, in the bar, by its mark: its name goes on with the player's level and coins. */
const pressingProfile = (page: Page) => () =>
	page.locator('button.tab.profile').first().press('Enter');

/** A row that opens a step in its sheet's place, as a setting's, by the end of its id. */
const settingRow = (page: Page, which: string) => page.locator(`${LAYERS} [id$="-${which}"]`);

/**
 * Opens a step from its row, in its sheet's place, as a setting's choices, waits until it shows,
 * and what `shows` finds in it where it says, and goes back with Escape, until its row shows
 * again. A sheet may keep the row hidden meanwhile, as "Your profile" does.
 */
async function stepInAndBack(page: Page, which: string, shows?: string): Promise<void> {
	const row = settingRow(page, which);
	await row.press('Enter');
	await until(async () => !(await row.isVisible()), `the ${which} step`);
	if (shows !== undefined) {
		await until(async () => (await page.locator(shows).count()) > 0, `the ${which} step's content`);
	}
	await page.keyboard.press('Escape');
	await until(() => row.isVisible(), `the ${which} row again`);
}

/** Every menu and dialog the player opens from the plaza in the room. */
export const MENUS: readonly Menu[] = [
	{
		name: 'Settings',
		run: async (page) => {
			await openLayer(page, pressingNamed(page, 'Settings'), 'the settings');
			for (const which of ['language', 'sound', 'graphics', 'streamer']) {
				await stepInAndBack(page, which);
			}
			await closeLayer(page, 'the settings');
		},
	},
	{
		name: 'Your profile',
		run: async (page) => {
			await openLayer(page, pressingProfile(page), 'your profile');
			// The Shop, whose preview draws the character in 3D once its choices came.
			await stepInAndBack(page, 'shop', `${LAYERS} input:checked`);
			await closeLayer(page, 'your profile');
		},
	},
	{
		name: 'Your account',
		run: async (page) => {
			await openLayer(page, pressingProfile(page), 'your profile');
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
		name: "The room's panel",
		run: (page) => inRoomPanel(page, async () => {}),
	},
	{
		// A gesture, then a phrase, each from Emotes, whose sheet a pick closes, until the phrase's
		// bubble is gone: nothing either leaves behind.
		name: 'Gestures and phrases',
		run: async (page) => {
			for (const pick of ['Dance', 'Good game!']) {
				await openLayer(page, pressingNamed(page, 'Emotes'), 'the gestures and phrases');
				const before = await layers(page);
				await pressingNamed(page, pick)();
				await until(async () => (await layers(page)) < before, 'the gestures and phrases to close');
			}
			const said = page.getByText('Good game!', { exact: true });
			await until(async () => (await said.count()) === 0, 'the phrase to go');
		},
	},
	{
		name: "A member's card",
		run: (page) =>
			inRoomPanel(page, async () => {
				const member = page.locator(`${ROOM_PANEL} button.member`, { hasText: 'Other' });
				await openLayer(page, () => member.press('Enter'), "a member's card");
				await closeLayer(page, "a member's card");
			}),
	},
	{
		name: "The room's QR code",
		run: (page) =>
			inRoomPanel(page, async () => {
				await openLayer(
					page,
					() => page.locator(ROOM_PANEL).getByRole('button', { name: 'QR code' }).press('Enter'),
					"the room's QR code",
				);
				await closeLayer(page, "the room's QR code");
			}),
	},
	{
		name: 'Leaving the room',
		run: (page) =>
			inRoomPanel(page, async () => {
				await openLayer(
					page,
					() =>
						page
							.locator(ROOM_SHEET)
							.getByRole('button', { name: 'Leave', exact: true })
							.press('Enter'),
					'the leaving dialog',
				);
				await closeLayer(page, 'the leaving dialog');
			}),
	},
];
