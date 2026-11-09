// Tutti Frutti's own icons, as the production client draws them: a picked category's check. Material
// Icons' round set (https://fonts.google.com/icons), from the @material-design-icons/svg package,
// version 0.14.15, under its license in material-icons-license.txt beside this file.
import type { IconShape } from '@partydita/game-kit';

const shape = (d: string): IconShape => ({ d });

export const ICONS = {
	check: shape(
		'M9 16.17 5.53 12.7a.996.996 0 1 0-1.41 1.41l4.18 4.18c.39.39 1.02.39 1.41 0L20.29 7.71a.996.996 0 1 0-1.41-1.41L9 16.17z',
	),
} as const satisfies Readonly<Record<string, IconShape>>;
