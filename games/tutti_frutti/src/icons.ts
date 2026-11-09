// Tutti Frutti's own icons, as the production client draws them: a picked category's check, a
// player's own category, and the answers on their way. Material Icons' round set
// (https://fonts.google.com/icons), from the @material-design-icons/svg package, version 0.14.15,
// under its license in material-icons-license.txt beside this file.
import type { IconShape } from '@partydita/game-kit';

const shape = (d: string): IconShape => ({ d });

export const ICONS = {
	check: shape(
		'M9 16.17 5.53 12.7a.996.996 0 1 0-1.41 1.41l4.18 4.18c.39.39 1.02.39 1.41 0L20.29 7.71a.996.996 0 1 0-1.41-1.41L9 16.17z',
	),
	person: shape(
		'M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v1c0 .55.45 1 1 1h14c.55 0 1-.45 1-1v-1c0-2.66-5.33-4-8-4z',
	),
	cloudUpload: shape(
		'M19.35 10.04A7.49 7.49 0 0 0 12 4C9.11 4 6.6 5.64 5.35 8.04A5.994 5.994 0 0 0 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96zM14 13v4h-4v-4H7l4.65-4.65c.2-.2.51-.2.71 0L17 13h-3z',
	),
} as const satisfies Readonly<Record<string, IconShape>>;
