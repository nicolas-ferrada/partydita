<script lang="ts">
	// A line that says what the host picked, to everyone else, as the production client's lobby does:
	// a small icon and the words, muted.
	import Icon from './Icon.svelte';
	import type { IconShape } from './icons';

	let {
		icon,
		text,
		lang,
	}: {
		icon: IconShape;
		text: string;
		/** The language the words are in, where it isn't the screen's. */
		lang?: string;
	} = $props();
</script>

<p class="line">
	<Icon {icon} size={16} />
	<span {lang}>{text}</span>
</p>

<style>
	.line {
		display: flex;
		align-items: center;
		gap: 6px;
		margin: 0;
		color: var(--kit-muted);
	}
</style>
