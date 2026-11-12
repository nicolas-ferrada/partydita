<script lang="ts">
	// A part of a lobby that opens on a press, as the production client's "Advanced options": its
	// title with a ▾ that turns as it opens, closed until then.
	import type { Snippet } from 'svelte';
	import Icon from './Icon.svelte';
	import { ICONS } from './icons';

	let {
		title,
		children,
	}: {
		title: string;
		children: Snippet;
	} = $props();

	const id = $props.id();
	let open = $state(false);
</script>

<div class="fold">
	<button
		type="button"
		class="head"
		aria-expanded={open}
		aria-controls="{id}-body"
		onclick={() => (open = !open)}
	>
		<span class="title">{title}</span>
		<span class={{ turn: true, open }}><Icon icon={ICONS.expand} /></span>
	</button>
	{#if open}
		<div id="{id}-body" class="body">{@render children()}</div>
	{/if}
</div>

<style>
	.head {
		display: flex;
		align-items: center;
		width: 100%;
		min-height: var(--ui-size-row);
		margin: 0;
		padding: 0;
		border: 0;
		background: transparent;
		color: var(--ui-text);
		font: var(--ui-text-subheading);
		text-align: start;
		cursor: pointer;
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	.head:focus {
		outline: var(--ui-size-ring) solid var(--ui-ring);
		outline-offset: var(--ui-size-ring-offset);
	}

	:global(html:not([data-gamepad])) .head:focus:not(:focus-visible) {
		outline: none;
	}

	.title {
		flex: 1;
	}

	.turn {
		display: inline-flex;
		color: var(--ui-muted);
		transition: transform 200ms;
	}

	.turn.open {
		transform: rotate(180deg);
	}

	@media (prefers-reduced-motion: reduce) {
		.turn {
			transition: none;
		}
	}

	.body {
		display: flex;
		flex-direction: column;
		padding-bottom: var(--ui-space-2);
	}
</style>
