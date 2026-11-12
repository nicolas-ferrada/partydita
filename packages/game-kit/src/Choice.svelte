<script lang="ts">
	// A big choice of a player, as the production client's vote: a card with their avatar, their name
	// big and what they did under it, ringed as anything picked, with a check, while it's the
	// player's pick. One button, named after them and what it says, for screen readers.
	import type { GameSeat } from './context';
	import Face from './Face.svelte';
	import Icon from './Icon.svelte';
	import { ICONS } from './icons';
	import Ring from './Ring.svelte';

	let {
		seat,
		name,
		detail = '',
		picked,
		onpick,
		disabled = false,
	}: {
		seat: GameSeat | undefined;
		name: string;
		/** Under the name, as their clues. */
		detail?: string;
		/** It's the player's pick. */
		picked: boolean;
		onpick: () => void;
		disabled?: boolean;
	} = $props();
</script>

<button
	type="button"
	class={{ choice: true, picked }}
	aria-pressed={picked}
	aria-label={detail === '' ? name : `${name}: ${detail}`}
	{disabled}
	onclick={onpick}
>
	<Face {seat} />
	<span class="who" aria-hidden="true">
		<span class="name">{name}</span>
		{#if detail !== ''}
			<span class="detail">{detail}</span>
		{/if}
	</span>
	{#if picked}
		<Icon icon={ICONS.checkCircle} />
		<Ring radius="var(--ui-radius-card)" />
	{/if}
</button>

<style>
	.choice {
		position: relative;
		box-sizing: border-box;
		display: flex;
		align-items: center;
		gap: var(--ui-space-3);
		width: 100%;
		min-height: var(--ui-size-row);
		margin: 0;
		padding: var(--ui-space-3) var(--ui-space-4);
		border: 0;
		border-radius: var(--ui-radius-card);
		background: var(--ui-surface);
		color: var(--ui-text);
		font: var(--ui-text-body);
		text-align: start;
		cursor: pointer;
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	@media (hover: hover) {
		.choice:hover:not(:disabled) {
			background-image: linear-gradient(rgb(var(--ui-text-rgb) / 6%), rgb(var(--ui-text-rgb) / 6%));
		}
	}

	.choice:active:not(:disabled) {
		background-image: linear-gradient(rgb(var(--ui-text-rgb) / 10%), rgb(var(--ui-text-rgb) / 10%));
	}

	.choice:disabled {
		cursor: default;
		opacity: var(--ui-disabled);
	}

	.choice:focus {
		outline: var(--ui-size-ring) solid var(--ui-ring);
		outline-offset: var(--ui-size-ring-offset);
	}

	:global(html:not([data-gamepad])) .choice:focus:not(:focus-visible) {
		outline: none;
	}

	.who {
		display: flex;
		flex: 1;
		flex-direction: column;
		min-width: 0;
	}

	.name {
		overflow: hidden;
		font: var(--ui-text-subheading);
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.detail {
		color: var(--ui-muted);
		font: var(--ui-text-small);
	}
</style>
