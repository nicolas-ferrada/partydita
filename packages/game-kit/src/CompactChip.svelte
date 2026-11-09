<script lang="ts">
	// A label with its icon, as the production client draws Material's compact chip, as a question's
	// category or a word played: outlined, its icon in the theme's pink, on one line that never grows
	// past its place, its end cut short where it doesn't fit. Nothing to press.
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
		gap: 4px;
		box-sizing: border-box;
		min-width: 0;
		max-width: 100%;
		height: 28px;
		padding: 0 8px 0 6px;
		border: 1px solid var(--kit-outline-variant);
		border-radius: 8px;
		color: var(--kit-on-surface);
		font-size: 14px;
		font-weight: 500;
	}

	.mark {
		display: inline-flex;
		flex: none;
		color: var(--kit-pink);
	}

	.label {
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
</style>
