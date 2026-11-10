<script lang="ts">
	// What someone in the audience waits for, said alike in every game, as the production client's:
	// in a panel, an hourglass and the game's words, as "Waiting: the audience gives no clue, it only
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
		gap: 10px;
		margin: 0;
		font-weight: 700;
	}

	.glass {
		display: inline-flex;
		flex: none;
		color: rgb(255 255 255 / 70%);
	}

	.words {
		flex: 1;
		min-width: 0;
	}
</style>
