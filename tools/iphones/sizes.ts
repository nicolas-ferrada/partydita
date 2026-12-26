// The iPhones the check opens, held upright in Safari, by what Safari leaves the page with its bars
// showing, in CSS pixels, and how big ¡Cambio!'s square was on each when it was last looked at: the
// check fails where it's smaller. Whoever changes the screen on purpose changes the number here.

/** The screens the square is measured on, each a state of the accessibility check's list. */
export const SCREENS = {
	/** ¡Cambio! by itself, with nine at the table. */
	alone: 'cambio/playing/nine',
	/** As a round of the Zapping, under its banner, with the same nine. */
	zapping: 'shuffle/round/cambio/nine',
} as const;

export type Screen = keyof typeof SCREENS;

export interface IPhone {
	/** The models that leave the page this size, and how Safari is set where it isn't as it comes. */
	readonly name: string;
	readonly width: number;
	readonly height: number;
	/** The side the square had, in CSS pixels, by screen. */
	readonly square: Readonly<Record<Screen, number>>;
}

/**
 * The page's sizes are Playwright's for each model, which leave out Safari's bars, but the SE's, whose
 * bars it doesn't. "Address bar at the bottom" is Safari's own setting since iOS 26, which leaves an
 * iPhone 17 Pro's page 654 px, 27 less than the size above it, and is taken to leave as much less on
 * the others. "Larger text" is the screen's Display Zoom, which lays an iPhone 12 to 16 out 320 px
 * wide.
 */
export const IPHONES: readonly IPhone[] = [
	{ name: 'SE (2nd, 3rd), 8', width: 375, height: 553, square: { alone: 343, zapping: 309 } },
	{ name: '12 mini, 13 mini', width: 375, height: 629, square: { alone: 343, zapping: 343 } },
	{ name: 'X, XS, 11 Pro', width: 375, height: 635, square: { alone: 343, zapping: 343 } },
	{ name: '16e, 17e', width: 390, height: 651, square: { alone: 358, zapping: 358 } },
	{ name: '12, 13, 14', width: 390, height: 664, square: { alone: 358, zapping: 358 } },
	{ name: '14 Pro, 15, 16', width: 393, height: 659, square: { alone: 361, zapping: 361 } },
	{ name: '16 Pro, 17, 17 Pro', width: 402, height: 681, square: { alone: 370, zapping: 370 } },
	{ name: 'XR, 11', width: 414, height: 715, square: { alone: 382, zapping: 382 } },
	{ name: 'Air', width: 420, height: 719, square: { alone: 388, zapping: 388 } },
	{
		name: '12 and 13 Pro Max, 14 Plus',
		width: 428,
		height: 746,
		square: { alone: 396, zapping: 396 },
	},
	{
		name: '14 and 15 Pro Max, 15 and 16 Plus',
		width: 430,
		height: 739,
		square: { alone: 398, zapping: 398 },
	},
	{ name: '16 and 17 Pro Max', width: 440, height: 763, square: { alone: 408, zapping: 408 } },
	{
		name: '13 mini, address bar at the bottom',
		width: 375,
		height: 602,
		square: { alone: 343, zapping: 318 },
	},
	{
		name: '16e, address bar at the bottom',
		width: 390,
		height: 624,
		square: { alone: 358, zapping: 340 },
	},
	{
		name: '15 and 16, address bar at the bottom',
		width: 393,
		height: 632,
		square: { alone: 361, zapping: 348 },
	},
	{
		name: '17 Pro, address bar at the bottom',
		width: 402,
		height: 654,
		square: { alone: 370, zapping: 370 },
	},
	{ name: '12 to 16, larger text', width: 320, height: 513, square: { alone: 277, zapping: 225 } },
];
