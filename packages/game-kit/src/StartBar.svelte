<script lang="ts">
	// A lobby's foot, always in sight, as the production client's: the host's "Start", with why the
	// room didn't start under it, and for everyone else, who starts it.
	import type { Snippet } from 'svelte';
	import GameButton from './GameButton.svelte';
	import type { KitTranslate } from './texts';

	let {
		kit,
		hosting,
		host,
		onstart,
		disabled = false,
		reason,
	}: {
		kit: KitTranslate;
		/** The player hosts the room: theirs is the start. */
		hosting: boolean;
		/** Who hosts it, by name, or undefined while nobody does. */
		host: string | undefined;
		onstart: () => void;
		/** "Start" can't be pressed now, as while it's on its way. */
		disabled?: boolean;
		/** Why the room didn't start, under "Start". */
		reason?: Snippet;
	} = $props();
</script>

<div class="bar">
	<div class="column">
		{#if hosting}
			<GameButton {disabled} onclick={onstart}>{kit('kit.start')}</GameButton>
			{@render reason?.()}
		{:else if host !== undefined}
			<p class="waiting">{kit('kit.waitHost', { name: host })}</p>
		{/if}
	</div>
</div>

<style>
	/* Stuck to the foot of what scrolls, over the lobby's end as it passes under it. */
	.bar {
		position: sticky;
		z-index: 1;
		bottom: 0;
		box-sizing: border-box;
		width: 100%;
		padding: 12px 20px 14px;
		border-top: 1px solid rgb(255 255 255 / 8%);
		background: rgb(var(--kit-bottom-rgb) / 94%);
	}

	@media (max-height: 699px) {
		.bar {
			padding: 8px 20px;
		}
	}

	.column {
		display: flex;
		flex-direction: column;
		max-width: 460px;
		margin: 0 auto;
	}

	.waiting {
		margin: 0;
		color: var(--kit-muted);
		font-size: 16px;
		text-align: center;
	}
</style>
