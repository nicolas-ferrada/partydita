<script lang="ts">
	// The round's card, on the design system's card: the round's line, "Your boss is a perfect 10,
	// but…", as its heading, with what the phase puts at its end, as the player's number; and with a
	// but on screen, that but big under the line, which shows smaller and quieter over it. Both are
	// the server's, in the room's language.
	import type { Snippet } from 'svelte';

	let {
		prompt,
		but = null,
		aside,
	}: {
		/** The round's line. */
		prompt: string;
		/** The but on screen, or none. */
		but?: string | null;
		/** At the card's end, beside the line alone, as the player's number. */
		aside?: Snippet | undefined;
	} = $props();
</script>

<div class={{ card: true, beside: aside !== undefined && but === null }}>
	<div class="words">
		<p class={{ prompt: true, over: but !== null }}>{prompt}</p>
		{#if but !== null}
			<p class="but">{but}</p>
		{/if}
	</div>
	{#if aside && but === null}
		{@render aside()}
	{/if}
</div>

<style>
	/* As wide as its column, up to the production client's, and centered in a wider one. */
	.card {
		box-sizing: border-box;
		display: flex;
		align-items: center;
		gap: var(--ui-space-3);
		width: 100%;
		max-width: var(--kit-piece);
		margin-inline: auto;
		padding: var(--ui-space-5) var(--ui-space-4);
		border-radius: var(--ui-radius-card);
		background: var(--ui-surface);
		color: var(--ui-text);
		text-align: center;
	}

	/* The line at the start, and what the phase puts beside it at the end. */
	.beside {
		padding: var(--ui-space-3) var(--ui-space-3) var(--ui-space-3) var(--ui-space-4);
		text-align: start;
	}

	.words {
		flex: 1;
		min-width: 0;
	}

	p {
		margin: 0;
		overflow-wrap: anywhere;
	}

	.prompt {
		font: var(--ui-text-heading);
	}

	.over {
		color: var(--ui-muted);
		font: var(--ui-text-label);
	}

	.but {
		margin-top: var(--ui-space-1);
		font: var(--ui-text-title);
	}
</style>
