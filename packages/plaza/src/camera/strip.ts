// The strip: a table framed for the low, wide view above a game, refit to the strip's shape.
import { fit } from '../shot';
import type { Table } from '../tables';
import type { View } from './director';

/** The tables' strip shots are framed for a strip this shape: 1440 by 260 pixels, a PC's. */
export const STRIP_ASPECT = 1440 / 260;

/** The widest a strip's shot opens on a narrower strip, in degrees, before it steps back. */
const MAX_FOV = 30;

/** The strip's view of `table`. */
export const stripView =
	(table: Table): View =>
	(aspect) =>
		fit(table.strip, STRIP_ASPECT, aspect, MAX_FOV);
