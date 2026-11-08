<script lang="ts">
	// A player to point at or vote for: a finger-sized row with their avatar and name, pressed while
	// it's the player's pick. One the player can't pick, as themselves or while they watch, shows the
	// same without being a button.
	import type { Snippet } from 'svelte';
	import type { Play } from '../play';
	import Seat from './Seat.svelte';

	let {
		id,
		play,
		pressed,
		onpick,
		disabled = false,
		sending = false,
		children,
	}: {
		id: string;
		play: Play;
		/** Whether it's the player's pick now. */
		pressed: boolean;
		/** Picks them, or nothing when the player can't pick them. */
		onpick: (() => void) | undefined;
		/** Can't be picked for now, as while the room opens again. */
		disabled?: boolean;
		/** The pick is on its way. */
		sending?: boolean;
		/** What it says besides, such as who points at them. */
		children?: Snippet;
	} = $props();
</script>

{#if onpick}
	<button
		type="button"
		class={{ pick: true, pressed, sending }}
		aria-pressed={pressed}
		{disabled}
		onclick={onpick}
	>
		<Seat {id} {play} />
		{@render children?.()}
	</button>
{:else}
	<div class={{ pick: true, pressed }}>
		<Seat {id} {play} />
		{@render children?.()}
	</div>
{/if}

<style>
	.pick {
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		justify-content: center;
		gap: 4px;
		width: 100%;
		min-height: 56px;
		padding: 8px 12px;
		border: 2px solid transparent;
		border-radius: 14px;
		background: rgb(255 255 255 / 8%);
		color: inherit;
		font: inherit;
		text-align: start;
	}

	button.pick {
		cursor: pointer;
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	@media (hover: hover) {
		button.pick:hover:not(:disabled) {
			background: rgb(255 255 255 / 14%);
		}
	}

	button.pick:active:not(:disabled) {
		transform: scale(0.98);
	}

	button.pick:disabled {
		cursor: default;
		opacity: 0.6;
	}

	.pressed {
		border-color: #ffd166;
		background: rgb(255 209 102 / 18%);
	}

	.sending {
		border-style: dashed;
	}

	button.pick:focus {
		outline: 3px solid #0b62d6;
		outline-offset: 3px;
	}

	:global(html:not([data-gamepad])) button.pick:focus:not(:focus-visible) {
		outline: none;
	}
</style>
