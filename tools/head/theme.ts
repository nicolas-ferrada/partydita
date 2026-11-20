// Writes the theme's colors the page's head names by their roles, from the theme's one source, as
// the build makes the page: the browser's own bars take the sky's top before the app loads. And
// writes the theme's values into the splash's stylesheet, which draws before the app's script
// writes them on the page's root.
import { COLOR, themeProperties, type ColorName } from '../../packages/ui/src/theme.ts';

// Where the page names a color: its role, as in %theme:skyTop%. Vite leaves it be, since it isn't
// an environment variable's name.
const PLACEHOLDER = /%theme:(\w+)%/g;

// Where a stylesheet reads one of the theme's custom properties, as every component does.
const PROPERTY = /var\(\s*(--ui-[\w-]+)\s*\)/g;

const isRole = (name: string): name is ColorName => Object.hasOwn(COLOR, name);

/** The page with each color it names written in. Throws on a role the theme lacks. */
export function writePageTheme(html: string): string {
	return html.replace(PLACEHOLDER, (_, name: string) => {
		if (!isRole(name)) throw new Error(`The page names a color the theme lacks: ${name}`);
		return COLOR[name];
	});
}

const PHONE = themeProperties('phone');
const COMPUTER = themeProperties('computer');

/**
 * A stylesheet with each of the theme's custom properties it reads written in as its value. Before
 * the script runs, the page doesn't know its layout, so it throws on a property the layouts differ
 * in, as on one the theme lacks, so that a build never ships either.
 */
export function writeStyleTheme(css: string): string {
	return css.replace(PROPERTY, (_, name: string) => {
		const value = PHONE[name];
		if (value === undefined) throw new Error(`A stylesheet reads a value the theme lacks: ${name}`);
		if (COMPUTER[name] !== value) {
			throw new Error(`A stylesheet reads a value that depends on the layout: ${name}`);
		}
		return value;
	});
}
