<script lang="ts">
	// The level line under a player's name, on "Your profile" and a player's card: "Level 7 ·
	// Silver", in the primary's yellow, as the XP bar's fill.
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

<p class="level">{levelLine(i18n, level)}</p>

<style>
	.level {
		margin: 0;
		color: var(--ui-primary);
		font: var(--ui-text-subheading);
	}
</style>
