// The app's one look, Mango: the theme's colors and the accents the games draw with, the sky and its
// bokeh, the answer options' gradients, a phone's and a computer's radii, type, spacing, sizes and
// elevations, and how a wait shows. Plain data, the one source of each value: the page reads them
// as custom properties (`--ui-*`, from `themeProperties`), which `applyTheme` writes on its root,
// and a picture drawn on a canvas reads them here. It imports nothing, so that the build reads it
// too, for the page's head.

/** What the page is laid out for, which a few sizes follow. */
export type Layout = 'phone' | 'computer';

/** A value a phone and a computer each take their own of. */
export interface ByLayout<T> {
	readonly phone: T;
	readonly computer: T;
}

/**
 * A size that follows the page's width, in CSS pixels: `share` of it, but never under `narrow` nor
 * over `wide`, so that it grows with the page by itself, with no breakpoint of its own. Its custom
 * property is the `clamp()` of the three: `narrow` up to a page `narrow / share` wide, and `wide`
 * from a page `wide / share` wide.
 */
export interface ByWidth {
	readonly narrow: number;
	readonly wide: number;
	readonly share: number;
}

/** The theme's roles, each a color the page draws in for one purpose. */
export const COLOR = {
	/** The sky, from its top to its foot: the page's and a game's background (SKY). */
	skyTop: '#4B3A85',
	skyMiddle: '#643F86',
	skyBottom: '#7E4782',
	/** Cards, the phone's bar, the computer's dock, groups of rows, what floats over the plaza. */
	surface: '#5B4699',
	/** Chips, secondary buttons, dividers, tracks, a sheet's handle. */
	raised: '#6C56AE',
	/** Sheets, dialogs, notices, the computer's panels. */
	sheet: '#4A3884',
	/** Fields. */
	sunken: '#3E2F74',
	/** Words. */
	text: '#FFF7FB',
	/** Quieter words, icons at rest. */
	muted: '#E9DDF7',
	/** A field's edge, an outline. */
	border: '#B9A6E6',
	/** Play, and each screen's one main action; a picked segment, a switch on, a progress's fill. */
	primary: '#FFD166',
	/** The focus ring of the keyboard and a controller. */
	ring: '#FFD166',
	/** Links, and only links: never a fill. */
	link: '#FFC49A',
	/**
	 * Tips and first-time bubbles, the urgent timer, the Daily Trivia's accent, the mark of
	 * Partydita's team: a fill.
	 */
	tip: '#FF9AC6',
	/** Online, a right answer, points won. */
	success: '#7EE8C4',
	/** The fill of an action that can't be undone; a wrong answer's ring. */
	danger: '#FFB4AB',
	/** Danger as words, where `danger` itself comes short of 4.5:1 on a surface or the sky. */
	dangerWords: '#FFC7C0',
	/** Words on every bright fill: the primary, a link's, a tip's, success, danger, an option. */
	ink: '#3A0F24',
	/** The ring of a choice picked. */
	selected: '#FFF7FB',
	/** The room's QR code: its modules on the one light square a code needs. */
	qrDark: '#1D1440',
	qrLight: '#FFF7FB',
	/** A playing card's face, the other light surface. */
	cardFace: '#FFFFFF',
	/** The peach a playing card's back runs to from the accents' pink, as 21's cards always have. */
	cardBack: '#EFBC95',
} as const;

export type ColorName = keyof typeof COLOR;

/** The accents the games' art, the avatars and the confetti draw with. */
export const ACCENT = {
	pink: '#FF5DA2',
	yellow: '#FFD166',
	mint: '#06D6A0',
	sky: '#4CC9F0',
	lilac: '#B388FF',
	orange: '#FF9F5B',
	coral: '#FF6B6B',
	red: '#D9263E',
	// The answer options' gradients' other ends.
	blue: '#5B8DEF',
	teal: '#2EC4B6',
	violet: '#9B6BFF',
} as const;

export type AccentName = keyof typeof ACCENT;

/**
 * What a game's card paints that is neither a role nor an accent: its outline in the 3D plaza's
 * ink, as the plaza outlines everything, and the plaza's wood and a letter tile's cream. The 2D
 * plaza draws its table in them too.
 */
export const PROP = {
	ink: '#1D1440',
	wood: '#C98042',
	cream: '#FFF6E8',
} as const;

/** A color seen through: an opaque one, and how much of it shows, from 0 to 1. */
export interface Shade {
	readonly color: string;
	readonly alpha: number;
}

/** The colors the page draws seen through. */
export const SHADE = {
	/** Behind a dialog or a sheet, over everything. */
	veil: { color: '#1E0F3C', alpha: 0.45 },
	/** The elevations' shadow (LIFT). */
	shadow: { color: '#1E0A32', alpha: 0.4 },
	/** A key's hint. */
	key: { color: '#0A041E', alpha: 0.3 },
	/** A key's hint on the primary. */
	keyOnPrimary: { color: COLOR.ink, alpha: 0.14 },
	/**
	 * The veil over a game's color, its world, in its lobby at the table: deepest at a phone's foot
	 * and a computer's left, as deep as the words need wherever they go, and lightest where none go.
	 */
	worldDeep: { color: '#000000', alpha: 0.8 },
	worldWords: { color: '#000000', alpha: 0.66 },
	worldLight: { color: '#000000', alpha: 0.4 },
	/**
	 * The light glass a control takes over a game's world, as an option's chip and "How to play", and
	 * its edge: light enough to tell it apart, never so light that its words fall under 4.5:1.
	 */
	glass: { color: COLOR.text, alpha: 0.12 },
	glassEdge: { color: COLOR.text, alpha: 0.3 },
	/** A lobby's foot over the game's world, deep enough that what passes under it hardly shows. */
	foot: { color: '#12081C', alpha: 0.88 },
	/** The disc an answer option's letter sits in. */
	letter: { color: '#FFFFFF', alpha: 0.82 },
} as const satisfies Record<string, Shade>;

/**
 * The shade behind a title screen's card on a computer, as the entry's, from the screen's left edge
 * to the right, in the veil's color: each alpha with where it stands, as a share of the width. It
 * leaves the plaza bright at the right.
 */
export const TITLE_SHADE: readonly (readonly [number, number])[] = [
	[0.78, 0],
	[0.45, 0.38],
	[0, 0.6],
];

/** The sky, top to foot, each color with where it stands, as a share of the height. */
export const SKY: readonly (readonly [string, number])[] = [
	[COLOR.skyTop, 0],
	[COLOR.skyMiddle, 0.55],
	[COLOR.skyBottom, 1],
];

/**
 * The soft circles that drift over the sky behind a game, and how strongly they show: at 8%, where
 * words pass over one, the muted ones keep 4.5:1 on the sky's foot.
 */
export const BOKEH = {
	colors: [ACCENT.yellow, COLOR.tip, COLOR.success, ACCENT.sky],
	strength: 0.08,
} as const;

/**
 * The four answer options' gradients, at 135°, each from its first color to its second, none in
 * the main action's yellow, with words in `ink`. A two-way choice takes the first two. The third's
 * mint is the light one `success` is drawn in.
 */
export const OPTIONS: readonly (readonly [string, string])[] = [
	[ACCENT.pink, ACCENT.coral],
	[ACCENT.sky, ACCENT.blue],
	[COLOR.success, ACCENT.teal],
	[ACCENT.lilac, ACCENT.violet],
];

/** How round each piece's corners are, in CSS pixels. One number is either layout's. */
export const RADIUS = {
	/** A sheet's top corners on a phone, all of a computer's panel's. */
	sheet: { phone: 28, computer: 18 },
	dialog: { phone: 26, computer: 18 },
	notice: { phone: 20, computer: 14 },
	card: { phone: 20, computer: 14 },
	tile: { phone: 20, computer: 14 },
	/** A group of rows. */
	group: { phone: 18, computer: 14 },
	button: { phone: 18, computer: 12 },
	buttonSmall: { phone: 14, computer: 10 },
	field: { phone: 14, computer: 10 },
	option: { phone: 18, computer: 12 },
	chip: { phone: 15, computer: 8 },
	/** A chip or a round button over the plaza. */
	float: { phone: 22, computer: 12 },
	/** The phone's bar. */
	bar: 30,
	/** The computer's dock, and a tab in it. */
	dock: 14,
	dockTab: 10,
	play: { phone: 30, computer: 16 },
	/** The plaza's box on a phone. */
	box: 22,
	/** A game's panel: its top corners on a phone. */
	panel: { phone: 26, computer: 18 },
	segmented: { phone: 16, computer: 12 },
	segment: { phone: 12, computer: 9 },
	/** A tip's bubble. */
	tip: 16,
	/** A key's hint. */
	key: 6,
} as const satisfies Record<string, number | ByLayout<number>>;

/** The app's font: Roboto, which it ships, in its Regular and Bold. */
export const FONT = "Roboto, system-ui, -apple-system, 'Segoe UI', sans-serif";

/** A step of the type scale: its size in CSS pixels, its line height where it sets one, its weight. */
export interface TypeStep {
	readonly size: number | ByLayout<number>;
	readonly line?: number;
	readonly weight: 400 | 700;
}

/** The type scale. Nothing is smaller than 12 px. */
export const TYPE = {
	/** A game's name heading its lobby, its world's largest words. */
	display: { size: { phone: 40, computer: 56 }, line: 1, weight: 700 },
	/** The same on a short phone, where the lobby's height is scarce. */
	displayShort: { size: 32, line: 1, weight: 700 },
	title: { size: { phone: 26, computer: 28 }, line: 1.15, weight: 700 },
	heading: { size: { phone: 20, computer: 22 }, line: 1.2, weight: 700 },
	subheading: { size: 16, line: 1.3, weight: 700 },
	body: { size: 15, line: 1.45, weight: 400 },
	/** In `muted`. */
	small: { size: 13, line: 1.4, weight: 400 },
	label: { size: 14, weight: 700 },
	button: { size: { phone: 16, computer: 15 }, weight: 700 },
	buttonSmall: { size: 15, weight: 700 },
	chip: { size: 13, weight: 700 },
	tab: { size: 13, weight: 700 },
	field: { size: 17, weight: 400 },
	option: { size: 16, weight: 400 },
	play: { size: { phone: 17, computer: 22 }, weight: 700 },
	/** A key's hint. */
	key: { size: 12, weight: 700 },
} as const satisfies Record<string, TypeStep>;

/** The spacing scale, in CSS pixels: `--ui-space-1` is its first. */
export const SPACE = [4, 8, 12, 16, 20, 24, 32] as const;

/** The pieces' sizes, in CSS pixels. One number is either layout's. */
export const SIZE = {
	/** A control's height. */
	control: { phone: 52, computer: 44 },
	/** A small control's height: never under `touch` where the pointer is a finger. */
	controlSmall: { phone: 44, computer: 38 },
	/** The least a finger's target takes. */
	touch: 44,
	/** A round button. */
	round: 44,
	chip: 30,
	/** An option of a game's lobby as a chip, its name over what the room holds. */
	optionChip: { phone: 44, computer: 46 },
	/** A chip over the plaza. */
	float: 44,
	/** A face in a chip over the plaza, as in the room's on a computer. */
	floatFace: 28,
	/** A row's least height. */
	row: 54,
	/** An answer option's least height. */
	option: { phone: 60, computer: 52 },
	switchWidth: 50,
	switchHeight: 30,
	handleWidth: 40,
	handleHeight: 5,
	/** Play: a phone's square, rising `playRise` over its bar, and a computer's height. */
	play: { phone: 92, computer: 64 },
	playRise: 36,
	/** The phone's bar at the plaza's foot, as tall as its tabs. */
	bar: 76,
	/**
	 * How far what floats over the plaza keeps from the screen's edges, within its safe area: the
	 * phone's bar, the computer's dock and Play, a notice and a computer's panel.
	 */
	inset: { phone: 12, computer: 24 },
	/** How far the row of the room's chip and the gear keeps from the screen's top and sides. */
	insetTop: { phone: 12, computer: 20 },
	/**
	 * The least height the plaza's box over a phone's sheet keeps under the row of the room's chip and
	 * the gear, which stands over its top: a sheet is never taller than the screen leaves under it,
	 * and scrolls within itself.
	 */
	box: 120,
	/** A computer's panel at the right. */
	sheetWidth: 440,
	/**
	 * A computer's plaza at a table: a column the screen's height at its left, beside the game. A
	 * share of the page's width, at its narrowest on a page as narrow as a Discord window on a
	 * laptop, where the game needs the rest, and at its widest from a page where wider would only
	 * show more of the plaza around the table.
	 */
	plazaColumn: { narrow: 300, wide: 360, share: 0.3 },
	/** A card's width on a computer, as the game over's ranking beside its podium. */
	cardWidth: 380,
	/**
	 * A title screen's card on a computer, as the entry's: its width, how far it keeps from the
	 * screen's left, and the brand's logo atop it.
	 */
	titleCard: 400,
	titleCardSide: 72,
	titleLogo: 48,
	/**
	 * A computer's screen's column of cards beside its main one, as the Daily Trivia's steps and
	 * streak beside its question, and the least a card takes in a grid of them, as its questions.
	 */
	aside: 320,
	/** A dialog's width on a computer, and how far it keeps from a phone's sides. */
	dialogWidth: 480,
	dialogSide: 20,
	/** The widest a notice goes on a computer, and the disc its icon sits in. */
	noticeWidth: 600,
	noticeMark: 40,
	/** The disc the icon of a screen that stops everything sits in, as maintenance's. */
	mark: 64,
	/** A key's hint. */
	key: 22,
	/** The level's progress, its track's height. */
	progress: 8,
	/** A tip bubble's arrow. */
	tipArrow: 8,
	/** The focus ring and a choice's ring, and how far outside it they go. */
	ring: 3,
	ringOffset: 3,
	/** A field's edge. */
	edge: 2,
	/** A switch's and a segmented choice's edge. */
	edgeThin: 1.5,
	/** A divider between rows. */
	divider: 1,
	/** How far under a link's words its underline goes. */
	underline: 3,
	/** A chrome icon, a small one, as in a chip or at a row's end, and a large one, as Play's. */
	icon: 22,
	iconSmall: 18,
	iconLarge: 28,
	/** The dot before a chip's words that says someone is online. */
	dot: 9,
} as const satisfies Record<string, number | ByLayout<number> | ByWidth>;

/** How faded a control is while it can't be used. */
export const DISABLED = 0.4;

/** How a wait shows and what it waited for comes, in milliseconds. */
export const MOTION = {
	/**
	 * What comes after a wait fades in this long, rising a few pixels: the splash fades out as long,
	 * and the 3D plaza fades in on its first frame.
	 */
	fade: 180,
	/** A wait shorter than this shows nothing of its own: the shape of what's coming only past it. */
	waitDelay: 180,
	/** The least the shape of what's coming stays once it showed, so that it never flickers. */
	waitLeast: 300,
} as const;

/** An elevation's shadow: down, its blur, in CSS pixels, in the `shadow` shade. */
export const LIFT = {
	/** A chip or a round button over the plaza. */
	1: { y: 6, blur: 16 },
	/** The bar, the dock, Play, a notice. */
	2: { y: 10, blur: 30 },
	/** A dialog, a computer's game panel. */
	3: { y: 20, blur: 40 },
	/** A phone's sheet, cast upward. */
	sheet: { y: -10, blur: 30 },
} as const satisfies Record<string, { readonly y: number; readonly blur: number }>;

/**
 * A color's red, green and blue, as `rgb(var(--ui-<name>-rgb) / 22%)` reads them, since Safari on
 * an old iPhone mixes no colors in CSS.
 */
export function rgbOf(hex: string): string {
	const value = Number.parseInt(hex.slice(1), 16);
	return `${(value >> 16) & 255} ${(value >> 8) & 255} ${value & 255}`;
}

/** A shade as CSS writes it. */
export function shadeOf({ color, alpha }: Shade): string {
	return `rgb(${rgbOf(color)} / ${Math.round(alpha * 100)}%)`;
}

/** A name in the theme's data as its custom property's: `skyTop` is `sky-top`. */
const kebab = (name: string): string =>
	name.replace(/[A-Z]/g, (upper) => `-${upper.toLowerCase()}`);

const px = (value: number): string => `${value}px`;

/** A value for `layout`, from one either layout takes or one for each. */
function forLayout(value: number | ByLayout<number>, layout: Layout): number {
	return typeof value === 'number' ? value : value[layout];
}

/** A size as CSS writes it: for `layout`, or following the page's width, either layout's. */
function sizeOf(value: number | ByLayout<number> | ByWidth, layout: Layout): string {
	if (typeof value === 'number' || !('share' in value)) return px(forLayout(value, layout));
	return `clamp(${px(value.narrow)}, calc(${value.share * 100}vw / var(--ui-scale)), ${px(value.wide)})`;
}

/** A step of the type scale as the `font` shorthand. */
function fontOf(step: TypeStep, layout: Layout): string {
	const size = px(forLayout(step.size, layout));
	return `${step.weight} ${step.line === undefined ? size : `${size}/${step.line}`} ${FONT}`;
}

/** A gradient's colors, each where it stands, as CSS lists them. */
const stops = (colors: readonly (readonly [string, number])[]): string =>
	colors.map(([color, at]) => `${color} ${Math.round(at * 100)}%`).join(', ');

/**
 * Every value of the theme as the custom properties the page reads, for `layout`:
 * - each color as `--ui-<role>`, each accent as `--ui-accent-<name>` and each of the plaza's own as
 *   `--ui-prop-<name>`, with its `-rgb` triplet for an alpha over it, and each shade as
 *   `--ui-<name>`;
 * - the sky as `--ui-sky`, the options as `--ui-option-1` to `-4`, the bokeh as `--ui-bokeh-1` to
 *   `-4` and `--ui-bokeh-strength`, and the title screen's shade as `--ui-title-shade`;
 * - the radii as `--ui-radius-<piece>`, the sizes as `--ui-size-<piece>`, the spacing as
 *   `--ui-space-1` to `-7`, the elevations as `--ui-lift-<n>`, `--ui-disabled`, and how long what
 *   comes after a wait fades in, `--ui-fade`;
 * - each step of the type scale as a `font` shorthand, `--ui-text-<step>`, and the font as
 *   `--ui-font`.
 */
export function themeProperties(layout: Layout): Readonly<Record<string, string>> {
	const properties: Record<string, string> = {};
	for (const [name, color] of Object.entries(COLOR)) {
		properties[`--ui-${kebab(name)}`] = color;
		properties[`--ui-${kebab(name)}-rgb`] = rgbOf(color);
	}
	for (const [name, color] of Object.entries(ACCENT)) {
		properties[`--ui-accent-${name}`] = color;
		properties[`--ui-accent-${name}-rgb`] = rgbOf(color);
	}
	for (const [name, color] of Object.entries(PROP)) {
		properties[`--ui-prop-${name}`] = color;
		properties[`--ui-prop-${name}-rgb`] = rgbOf(color);
	}
	for (const [name, shade] of Object.entries(SHADE))
		properties[`--ui-${kebab(name)}`] = shadeOf(shade);
	properties['--ui-sky'] = `linear-gradient(180deg, ${stops(SKY)})`;
	properties['--ui-title-shade'] = `linear-gradient(90deg, ${stops(
		TITLE_SHADE.map(([alpha, at]) => [shadeOf({ color: SHADE.veil.color, alpha }), at] as const),
	)})`;
	for (const [i, [from, to]] of OPTIONS.entries()) {
		properties[`--ui-option-${i + 1}`] = `linear-gradient(135deg, ${from} 0%, ${to} 100%)`;
	}
	for (const [i, color] of BOKEH.colors.entries()) properties[`--ui-bokeh-${i + 1}`] = color;
	properties['--ui-bokeh-strength'] = String(BOKEH.strength);
	for (const [name, radius] of Object.entries(RADIUS)) {
		properties[`--ui-radius-${kebab(name)}`] = px(forLayout(radius, layout));
	}
	properties['--ui-font'] = FONT;
	for (const [name, step] of Object.entries(TYPE)) {
		properties[`--ui-text-${kebab(name)}`] = fontOf(step, layout);
	}
	for (const [i, space] of SPACE.entries()) properties[`--ui-space-${i + 1}`] = px(space);
	for (const [name, size] of Object.entries(SIZE)) {
		properties[`--ui-size-${kebab(name)}`] = sizeOf(size, layout);
	}
	const shadow = shadeOf(SHADE.shadow);
	for (const [name, { y, blur }] of Object.entries(LIFT)) {
		properties[`--ui-lift-${name}`] = `0 ${px(y)} ${px(blur)} ${shadow}`;
	}
	properties['--ui-disabled'] = String(DISABLED);
	properties['--ui-fade'] = `${MOTION.fade}ms`;
	return properties;
}
