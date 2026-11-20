<script lang="ts">
	// A player in a game's list, as the production client's rows: a card with their avatar, their
	// name, and what they did under it, such as their clues, with a mark at its end; ringed inside its
	// edge where it stands out, as whose turn it is. A button where the player can pick them, ringed
	// as anything picked while they're the player's pick. On a computer, where it's a card of a grid,
	// it fills its cell, and the mark goes under the rest where they don't fit beside each other.
	import type { Snippet } from 'svelte';
	import type { GameSeat } from './context';
	import Face from './Face.svelte';
	import Panel from './Panel.svelte';
	import Ring from './Ring.svelte';

	let {
		seat,
		name,
		highlight = false,
		onpick,
		pressed,
		disabled = false,
		label,
		details,
		end,
	}: {
		seat: GameSeat | undefined;
		/** Their name as the row says it, with "(you)" or that they're away. */
		name: string;
		/** Stands out, as whose turn it is. Where the row is a button, its pick shows instead. */
		highlight?: boolean;
		/** Picks them, or nothing where the player can't. */
		onpick?: () => void;
		/** Whether they're the player's pick, for screen readers, where the row is a button. */
		pressed?: boolean;
		/** Can't be picked for now, as while the room opens again. */
		disabled?: boolean;
		/** What the row says as a whole to screen readers, where its parts don't. */
		label?: string;
		/** Under the name. */
		details?: Snippet;
		/** At the row's end. */
		end?: Snippet;
	} = $props();
</script>

{#snippet row()}
	<Panel highlight={highlight && onpick === undefined} tight>
		<span class="row">
			<Face {seat} />
			<span class="who">
				<span class="name">{name}</span>
				{#if details}
					<span class="details">{@render details()}</span>
				{/if}
			</span>
			{@render end?.()}
		</span>
	</Panel>
{/snippet}

{#if onpick}
	<button
		type="button"
		class="pick"
		aria-pressed={pressed}
		aria-label={label}
		{disabled}
		onclick={onpick}
	>
		{@render row()}
		{#if pressed}
			<Ring radius="var(--ui-radius-card)" />
		{/if}
	</button>
{:else}
	<div class="still" role={label === undefined ? undefined : 'group'} aria-label={label}>
		{@render row()}
	</div>
{/if}

<style>
	.pick,
	.still {
		display: block;
		width: 100%;
	}

	.pick {
		position: relative;
		margin: 0;
		padding: 0;
		border: 0;
		border-radius: var(--ui-radius-card);
		background: transparent;
		color: inherit;
		font: inherit;
		text-align: start;
		cursor: pointer;
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	@media (hover: hover) {
		.pick:hover:not(:disabled) :global(.panel) {
			background-image: linear-gradient(rgb(var(--ui-text-rgb) / 6%), rgb(var(--ui-text-rgb) / 6%));
		}
	}

	.pick:active:not(:disabled) :global(.panel) {
		background-image: linear-gradient(rgb(var(--ui-text-rgb) / 10%), rgb(var(--ui-text-rgb) / 10%));
	}

	.pick:disabled {
		cursor: default;
		opacity: var(--ui-disabled);
	}

	.pick:focus {
		outline: var(--ui-size-ring) solid var(--ui-ring);
		outline-offset: var(--ui-size-ring-offset);
	}

	:global(html:not([data-gamepad])) .pick:focus:not(:focus-visible) {
		outline: none;
	}

	.row {
		display: flex;
		align-items: center;
		gap: var(--ui-space-3);
		min-width: 0;
	}

	.who {
		display: flex;
		flex: 1;
		flex-direction: column;
		min-width: 0;
	}

	.name {
		overflow: hidden;
		font-weight: 700;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.details {
		display: flex;
		flex-wrap: wrap;
		gap: var(--ui-space-1) var(--ui-space-2);
	}

	:global(html[data-layout='computer']) .pick,
	:global(html[data-layout='computer']) .still,
	:global(html[data-layout='computer']) .pick > :global(.panel),
	:global(html[data-layout='computer']) .still > :global(.panel) {
		height: 100%;
	}

	/* What the row holds keeps its whole width to choose its line by, the name and what's under it
	   giving way only on a line of their own. */
	:global(html[data-layout='computer']) .row {
		flex-wrap: wrap;
		row-gap: var(--ui-space-2);
	}

	:global(html[data-layout='computer']) .who {
		flex-basis: auto;
	}

	/* A name too long for a card's narrow line goes on to the next rather than being cut. */
	:global(html[data-layout='computer']) .name {
		white-space: normal;
		overflow-wrap: anywhere;
	}
</style>
