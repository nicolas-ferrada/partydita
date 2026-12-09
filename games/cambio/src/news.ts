// What the screen says as a block comes: the game starts, the next block is faster or harder, sudden
// death starts, or one more microgame for those who fell together ("¡Otra!"). What changed is read
// from the block the device saw before, when it saw one, never worked out from the game's rules.
import type { CambioView } from '@partydita/protocol';

export type News = 'start' | 'faster' | 'harder' | 'sudden' | 'otra';

/** What a block was played at, as the device saw it. */
export type Pace = Pick<CambioView, 'speed' | 'level' | 'sudden'>;

/**
 * What the screen says as the view's block comes, after the block the device saw `before`, or null
 * where it saw none. Null where nothing changed.
 */
export function newsOf(
	view: Pick<CambioView, 'block' | 'otra' | 'speed' | 'level' | 'sudden'>,
	before: Pace | null,
): News | null {
	if (view.otra > 0) return 'otra';
	if (view.block <= 1) return 'start';
	if (view.sudden && before?.sudden !== true) return 'sudden';
	if (before === null || view.speed > before.speed) return 'faster';
	if (view.level > before.level) return 'harder';
	return null;
}

/**
 * Follows the blocks as the views bring them: what the screen says of each, worked out once as it
 * comes, after the block seen before it, and the same for as long as it shows.
 */
export function followNews(): (
	view: Pick<CambioView, 'block' | 'otra' | 'speed' | 'level' | 'sudden'>,
) => News | null {
	let seen: { readonly block: number; readonly pace: Pace; readonly news: News | null } | null =
		null;
	return (view) => {
		if (seen?.block === view.block) return seen.news;
		const pace: Pace = { speed: view.speed, level: view.level, sudden: view.sudden };
		seen = { block: view.block, pace, news: newsOf(view, seen?.pace ?? null) };
		return seen.news;
	};
}
