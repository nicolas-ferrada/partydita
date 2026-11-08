<script lang="ts">
	// A player in a game's list, as the production client's rows: a panel with their avatar, their
	// name, and what they did under it, such as their clues, with a mark at its end; highlighted in
	// pink where it stands out, as whose turn it is. A button where the player can pick them.
	import type { Snippet } from 'svelte';
	import type { GameSeat } from './context';
	import Face from './Face.svelte';
	import Panel from './Panel.svelte';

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
	<Panel {highlight} tight>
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
		margin: 0;
		padding: 0;
		border: 0;
		border-radius: 16px;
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
			background-image: linear-gradient(rgb(255 255 255 / 4%), rgb(255 255 255 / 4%));
		}
	}

	.pick:active:not(:disabled) :global(.panel) {
		background-image: linear-gradient(rgb(255 255 255 / 8%), rgb(255 255 255 / 8%));
	}

	.pick:disabled {
		cursor: default;
	}

	.pick:focus {
		outline: 3px solid #0b62d6;
		outline-offset: 2px;
	}

	:global(html:not([data-gamepad])) .pick:focus:not(:focus-visible) {
		outline: none;
	}

	.row {
		display: flex;
		align-items: center;
		gap: 10px;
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
		gap: 4px 6px;
	}
</style>
