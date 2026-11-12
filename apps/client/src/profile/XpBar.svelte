<script lang="ts">
	// The bar toward the next level: the XP into the level of the XP it needs, as the server sent
	// them, filled in the primary's yellow on the raised track, and under it, what they are and
	// what's left. Told where it was, it fills from there; with less motion, it's drawn where it ends
	// at once. The bar is only a look: screen readers read its line.
	import { lessMotion } from '@partydita/game-kit/motion';
	import type { I18n } from '@partydita/ui';
	import { fillMotion, fillTransform, xpFill, xpLine, type LevelXp } from './xp';

	let {
		i18n,
		level,
		was,
		line,
	}: {
		i18n: Pick<I18n, 't'>;
		/** Where the level stands, as the server sent it. */
		level: LevelXp;
		/**
		 * The XP into this level the bar showed before, of the same XP needed, which it fills from:
		 * 0 after a level up. Left out, it's drawn where it ends at once.
		 */
		was?: number;
		/** The words under it, where its screen says more: left out, "15/60 XP · 45 XP to level 8". */
		line?: string;
	} = $props();

	const fill = $derived(xpFill(level.into, level.needed));

	// From where it was, on the screen's compositor: the element's own style holds where it ends.
	const filling = (node: HTMLElement): (() => void) | undefined => {
		const motion = fillMotion(was, level, lessMotion());
		if (motion === null || typeof node.animate !== 'function') return undefined;
		const running = node.animate(motion.frames, motion.timing);
		return () => running.cancel();
	};
</script>

<div class="bar" aria-hidden="true">
	<span class="fill" style:transform={fillTransform(fill)} {@attach filling}></span>
</div>
<p class="line">{line ?? xpLine(i18n, level)}</p>

<style>
	/* The track clips the fill, so that only the track's ends are round. */
	.bar {
		height: var(--ui-size-progress);
		overflow: hidden;
		border-radius: calc(var(--ui-size-progress) / 2);
		background: var(--ui-raised);
	}

	.fill {
		display: block;
		height: 100%;
		background: var(--ui-primary);
	}

	.line {
		margin: var(--ui-space-1) 0 0;
		color: var(--ui-muted);
		font: var(--ui-text-small);
	}
</style>
