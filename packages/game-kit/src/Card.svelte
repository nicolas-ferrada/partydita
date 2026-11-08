<script lang="ts">
	// One of a lobby's cards, as the production client's: a translucent block with its title, if it
	// has one, over what it holds.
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
		padding: 16px;
		border-radius: 20px;
		background: rgb(255 255 255 / 10%);
		text-align: start;
	}

	.title {
		margin: 0 0 10px;
		font-size: 17px;
		font-weight: 700;
	}
</style>
