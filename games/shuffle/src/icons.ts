// The Zapping's own icons, as the production client draws its banner: its mark, two arrows crossing,
// and the host's skip. Material Icons' round set (https://fonts.google.com/icons), from the
// @material-design-icons/svg package, version 0.14.15, under its license in
// material-icons-license.txt beside this file.
import type { IconShape } from '@partydita/game-kit';

const shape = (d: string): IconShape => ({ d });

export const SHUFFLE_ICONS = {
	// shuffle
	shuffle: shape(
		'M10.59 9.17 6.12 4.7a.996.996 0 1 0-1.41 1.41l4.46 4.46 1.42-1.4zm4.76-4.32 1.19 1.19L4.7 17.88a.996.996 0 1 0 1.41 1.41L17.96 7.46l1.19 1.19a.5.5 0 0 0 .85-.36V4.5c0-.28-.22-.5-.5-.5h-3.79a.5.5 0 0 0-.36.85zm-.52 8.56-1.41 1.41 3.13 3.13-1.2 1.2a.5.5 0 0 0 .36.85h3.79c.28 0 .5-.22.5-.5v-3.79c0-.45-.54-.67-.85-.35l-1.19 1.19-3.13-3.14z',
	),
	// skip_next
	skip: shape(
		'm7.58 16.89 5.77-4.07c.56-.4.56-1.24 0-1.63L7.58 7.11C6.91 6.65 6 7.12 6 7.93v8.14c0 .81.91 1.28 1.58.82zM16 7v10c0 .55.45 1 1 1s1-.45 1-1V7c0-.55-.45-1-1-1s-1 .45-1 1z',
	),
} as const satisfies Readonly<Record<string, IconShape>>;
