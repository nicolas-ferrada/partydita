// Trivia's own icons, as the production client draws them: the report's flag, outlined until the
// room takes the report, and filled once it has. Material Icons' round set
// (https://fonts.google.com/icons), from the @material-design-icons/svg package, version 0.14.15,
// under its license in material-icons-license.txt beside this file.
import type { IconShape } from '@partydita/game-kit';

export const FLAG_ICONS = {
	// outlined_flag
	outlined: {
		d: 'm14 6-.72-1.45c-.17-.34-.52-.55-.9-.55H6c-.55 0-1 .45-1 1v15c0 .55.45 1 1 1s1-.45 1-1v-6h5l.72 1.45a1 1 0 0 0 .89.55H19c.55 0 1-.45 1-1V7c0-.55-.45-1-1-1h-5zm4 8h-4l-1-2H7V6h5l1 2h5v6z',
	},
	// flag
	filled: {
		d: 'm14.4 6-.24-1.2c-.09-.46-.5-.8-.98-.8H6c-.55 0-1 .45-1 1v15c0 .55.45 1 1 1s1-.45 1-1v-6h5.6l.24 1.2c.09.47.5.8.98.8H19c.55 0 1-.45 1-1V7c0-.55-.45-1-1-1h-4.6z',
	},
} as const satisfies Readonly<Record<string, IconShape>>;
