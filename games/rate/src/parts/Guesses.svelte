<script lang="ts">
	// The numbers a guess may be, as the production client draws them: two rows of five, or one row
	// of ten on a computer, each a button on the design system's surface, the one the player picked
	// filled in the primary's yellow with ink words and ringed as anything picked among choices is. A
	// press guesses it, and another changes the guess. They wait, faded, while the room opens again.
	import { Ring } from '@partydita/game-kit';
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
			onclick={() => onguess(value)}
			>{value}{#if picked === value}<Ring radius="var(--ui-radius-option)" />{/if}</button
		>
	{/each}
</div>

<style>
	/* Five in a row, each an equal share of it, so that they lie in two rows of five, or on a computer
	   or a phone turned sideways all ten in one row; each keeps the room its ring takes out of its edge from the next, and none
	   is wider than the production client's. */
	.guesses {
		--across: 5;
		display: grid;
		grid-template-columns: repeat(var(--across), minmax(0, 1fr));
		gap: var(--ui-space-3);
		width: 100%;
		max-width: calc(var(--across) * 64px + (var(--across) - 1) * var(--ui-space-3));
		margin-inline: auto;
	}

	:global(html:is([data-layout='computer'], [data-sideways])) .guesses {
		--across: 10;
	}

	:global(html[data-sideways]) .guesses {
		gap: var(--ui-space-2);
	}

	.guess {
		position: relative;
		box-sizing: border-box;
		min-width: 0;
		height: var(--ui-size-option);
		margin: 0;
		padding: 0;
		border: 0;
		border-radius: var(--ui-radius-option);
		background: var(--ui-surface);
		color: var(--ui-text);
		font: var(--ui-text-heading);
		line-height: 1;
		cursor: pointer;
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	.picked {
		background: var(--ui-primary);
		color: var(--ui-ink);
	}

	/* Under a mouse and pressed, the raised tone, and the primary a little brighter, which only raise
	   their words' contrast. */
	@media (hover: hover) {
		.guess:hover:not(:disabled) {
			background: var(--ui-raised);
		}

		.picked:hover:not(:disabled) {
			background: var(--ui-primary);
			filter: brightness(1.06);
		}
	}

	.guess:active:not(:disabled) {
		background: var(--ui-raised);
	}

	.picked:active:not(:disabled) {
		background: var(--ui-primary);
	}

	.guess:disabled {
		opacity: var(--ui-disabled);
		cursor: default;
	}

	.guess:focus {
		outline: var(--ui-size-ring) solid var(--ui-ring);
		outline-offset: var(--ui-size-ring-offset);
	}

	/* A click or a tap shows no ring, and the keyboard and a gamepad do, as on every button. */
	:global(html:not([data-gamepad])) .guess:focus:not(:focus-visible) {
		outline: none;
	}
</style>
