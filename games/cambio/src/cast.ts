// Who a microgame draws: its star, who plays it on screen, and in La cuerda, who turns the rope at
// each end. The star is the player where they play, and where they're out, as they watch; anyone
// else watching sees one who still plays. The rope's turners are the game's other players, those
// still in first, up to two; where there are fewer, a post holds the rope's end. Only those with a
// seat are drawn, since a seat is what says what they wear.
import type { CambioView } from '@partydita/protocol';
import type { Plays } from './plays';

export interface Cast {
	/** Who plays the microgame on screen, or null where no one can be drawn. */
	readonly star: string | null;
	/** The star is the player, out of the game, watching. */
	readonly out: boolean;
	/** Who turns the rope at its left end and at its right, or null where a post holds it. */
	readonly turners: readonly [string | null, string | null];
}

/** Who the view's microgames draw for the player `you`, as this device takes the block. */
export function castOf(
	view: Pick<CambioView, 'players' | 'in'>,
	you: string,
	plays: Plays,
	seated: (id: string) => boolean,
): Cast {
	const out = view.players.includes(you) && !view.in.includes(you);
	const picked =
		plays === 'play' || out
			? you
			: (view.in.find((id) => id !== you && seated(id)) ?? (view.in.includes(you) ? you : null));
	const star = picked !== null && seated(picked) ? picked : null;
	const others = [...view.in, ...view.players.filter((id) => !view.in.includes(id))].filter(
		(id) => id !== star && seated(id),
	);
	return { star, out: star === you && out, turners: [others[0] ?? null, others[1] ?? null] };
}
