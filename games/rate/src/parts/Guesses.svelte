<script lang="ts">
	// The numbers a guess may be, as the production client draws them: two rows of five, each a
	// button, the one the player picked filled in yellow. A press guesses it, and another changes the
	// guess. They wait, dimmed, while the room opens again.
	import { GUESSES } from '../rating';

	let {
		picked,
		disabled,
		labelledby,
		onguess,
	}: {
		/** The guess shown as the player's, or none. */
		picked: number | null;
		disabled: boolean;
		/** The id of what says what they're for. */
		labelledby: string;
		onguess: (value: number) => void;
	} = $props();
</script>

<div class="guesses" role="group" aria-labelledby={labelledby}>
	{#each GUESSES as value (value)}
		<button
			type="button"
			class={{ guess: true, picked: picked === value }}
			aria-pressed={picked === value}
			{disabled}
			onclick={() => onguess(value)}>{value}</button
		>
	{/each}
</div>

<style>
	/* Five buttons and their gaps wide, so they wrap in two rows of five, and in more on a screen
	   too narrow for five. */
	.guesses {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 8px;
		width: calc(5 * 56px + 4 * 8px);
		max-width: 100%;
		margin-inline: auto;
	}

	.guess {
		flex: none;
		width: 56px;
		height: 52px;
		margin: 0;
		padding: 0;
		border: 0;
		border-radius: 14px;
		background: rgb(255 255 255 / 10%);
		color: #fff;
		font: inherit;
		font-size: 22px;
		font-weight: 900;
		line-height: 1;
		cursor: pointer;
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	.picked {
		background: var(--kit-yellow);
		color: var(--kit-ink);
	}

	/* Material's state layers, in the button's ink. */
	@media (hover: hover) {
		.guess:hover:not(:disabled) {
			background-image: linear-gradient(rgb(255 255 255 / 8%), rgb(255 255 255 / 8%));
		}

		.picked:hover:not(:disabled) {
			background-image: linear-gradient(rgb(var(--kit-ink-rgb) / 8%), rgb(var(--kit-ink-rgb) / 8%));
		}
	}

	.guess:active:not(:disabled) {
		background-image: linear-gradient(rgb(255 255 255 / 12%), rgb(255 255 255 / 12%));
	}

	.picked:active:not(:disabled) {
		background-image: linear-gradient(rgb(var(--kit-ink-rgb) / 12%), rgb(var(--kit-ink-rgb) / 12%));
	}

	.guess:disabled {
		opacity: 0.38;
		cursor: default;
	}

	.guess:focus {
		outline: 3px solid #0b62d6;
		outline-offset: 2px;
	}

	/* A click or a tap shows no ring, and the keyboard and a gamepad do, as on every button. */
	:global(html:not([data-gamepad])) .guess:focus:not(:focus-visible) {
		outline: none;
	}
</style>
