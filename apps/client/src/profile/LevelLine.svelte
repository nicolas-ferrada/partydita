<script lang="ts">
	// The level line, as the production client's profile and card show it under a player's name:
	// "Level 7 · Silver", in yellow.
	import { PALETTE } from '@partydita/game-kit/palette';
	import type { I18n } from '@partydita/ui';
	import { levelLine } from './level';

	let {
		i18n,
		level,
	}: {
		i18n: Pick<I18n, 't'>;
		/** The level, as the server sent it. */
		level: number;
	} = $props();
</script>

<p class="level" style:--yellow={PALETTE.yellow}>{levelLine(i18n, level)}</p>

<style>
	.level {
		margin: 0;
		color: var(--yellow);
		font-weight: 700;
	}
</style>
