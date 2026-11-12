<script lang="ts">
	// A label with its icon, as a chip, as a category or a word played: its icon in the quieter
	// words' color, on one line that never grows past its place, its end cut short where it doesn't
	// fit. Nothing to press.
	import Icon from './Icon.svelte';
	import type { IconShape } from './icons';

	let { icon, label }: { icon: IconShape; label: string } = $props();
</script>

<span class="chip">
	<span class="mark"><Icon {icon} size={16} /></span>
	<span class="label">{label}</span>
</span>

<style>
	.chip {
		display: inline-flex;
		align-items: center;
		gap: var(--ui-space-1);
		box-sizing: border-box;
		min-width: 0;
		max-width: 100%;
		height: var(--ui-size-chip);
		padding: 0 var(--ui-space-3) 0 var(--ui-space-2);
		border-radius: var(--ui-radius-chip);
		background: var(--ui-raised);
		color: var(--ui-text);
		font: var(--ui-text-chip);
	}

	.mark {
		display: inline-flex;
		flex: none;
		color: var(--ui-muted);
	}

	.label {
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
</style>
