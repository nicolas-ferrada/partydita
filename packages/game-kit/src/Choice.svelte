<script lang="ts">
	// A big choice of a player, as the production client's vote: their avatar, their name big and what
	// they did under it, filled in pink with a check while it's the player's pick. One button, named
	// after them and what it says, for screen readers.
	import type { GameSeat } from './context';
	import Face from './Face.svelte';
	import Icon from './Icon.svelte';
	import { ICONS } from './icons';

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
	{/if}
</button>

<style>
	.choice {
		box-sizing: border-box;
		display: flex;
		align-items: center;
		gap: 12px;
		width: 100%;
		margin: 0;
		padding: 14px;
		border: 0;
		border-radius: 16px;
		background: rgb(255 255 255 / 8%);
		color: inherit;
		font: inherit;
		text-align: start;
		cursor: pointer;
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	.picked {
		background: rgb(var(--kit-pink-rgb) / 35%);
	}

	@media (hover: hover) {
		.choice:hover:not(:disabled) {
			background-image: linear-gradient(rgb(255 255 255 / 4%), rgb(255 255 255 / 4%));
		}
	}

	.choice:active:not(:disabled) {
		background-image: linear-gradient(rgb(255 255 255 / 8%), rgb(255 255 255 / 8%));
	}

	.choice:disabled {
		cursor: default;
		opacity: 0.6;
	}

	.choice:focus {
		outline: 3px solid #0b62d6;
		outline-offset: 2px;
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
		font-size: 18px;
		font-weight: 700;
		line-height: 1.33;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.detail {
		color: rgb(255 255 255 / 80%);
	}
</style>
