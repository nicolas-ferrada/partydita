<script lang="ts">
	// What someone in the audience waits for, said alike in every game, as the production client's:
	// in a panel, a quiet hourglass and the game's words, as "Waiting: the audience gives no clue, it only
	// votes."
	import Icon from './Icon.svelte';
	import { ICONS } from './icons';
	import Panel from './Panel.svelte';

	let {
		text,
	}: {
		/** The game's words for what the audience waits for, and why. */
		text: string;
	} = $props();
</script>

<Panel>
	<p class="wait">
		<span class="glass"><Icon icon={ICONS.hourglassTop} size={20} /></span>
		<span class="words">{text}</span>
	</p>
</Panel>

<style>
	.wait {
		display: flex;
		align-items: center;
		gap: var(--ui-space-3);
		margin: 0;
		color: var(--ui-text);
		font: var(--ui-text-label);
	}

	.glass {
		display: inline-flex;
		flex: none;
		color: var(--ui-muted);
	}

	.words {
		flex: 1;
		min-width: 0;
	}
</style>
