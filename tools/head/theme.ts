// Writes the theme's colors the page's head names by their roles, from the theme's one source, as
// the build makes the page: the browser's own bars take the sky's top before the app loads.
import { COLOR, type ColorName } from '../../packages/ui/src/theme.ts';

// Where the page names a color: its role, as in %theme:skyTop%. Vite leaves it be, since it isn't
// an environment variable's name.
const PLACEHOLDER = /%theme:(\w+)%/g;

const isRole = (name: string): name is ColorName => Object.hasOwn(COLOR, name);

/** The page with each color it names written in. Throws on a role the theme lacks. */
export function writePageTheme(html: string): string {
	return html.replace(PLACEHOLDER, (_, name: string) => {
		if (!isRole(name)) throw new Error(`The page names a color the theme lacks: ${name}`);
		return COLOR[name];
	});
}
