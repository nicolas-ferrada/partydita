<script lang="ts">
	// One of a lobby's cards, in the design system's card: its title, if it has one, over what it
	// holds.
	import type { Snippet } from 'svelte';

	let {
		title,
		children,
	}: {
		title?: string;
		children: Snippet;
	} = $props();

	const id = $props.id();
</script>

<section class="card" aria-labelledby={title === undefined ? undefined : `${id}-title`}>
	{#if title !== undefined}
		<h3 id="{id}-title" class="title">{title}</h3>
	{/if}
	{@render children()}
</section>

<style>
	.card {
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		width: 100%;
		padding: var(--ui-space-4);
		border-radius: var(--ui-radius-card);
		background: var(--ui-surface);
		text-align: start;
	}

	.title {
		margin: 0 0 var(--ui-space-2);
		font: var(--ui-text-subheading);
	}
</style>
