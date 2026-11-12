<script lang="ts">
	// An option on or off: a track with a knob, at its start while off and its end while on, which a
	// press turns. Off, the raised tone inside a thin edge; on, the primary's yellow. Its target is a
	// finger's height, wider than the track it draws. Whoever draws it decides what a press does, and
	// says so back through `on`. While what a press asked is on its way, screen readers hear it's
	// busy, and another press does nothing.
	let {
		on,
		onchange,
		id,
		label,
		labelledby,
		describedby,
		disabled = false,
		busy = false,
	}: {
		/** Whether it's on now. */
		on: boolean;
		/** A press: what it asks to be. */
		onchange: (on: boolean) => void;
		/** For a label that names it with `for`. */
		id?: string | undefined;
		/** What it turns, which screen readers hear, where no words beside it name it. */
		label?: string | undefined;
		/** The id of the words beside it that name it. */
		labelledby?: string | undefined;
		/** The id of a text that says more about it. */
		describedby?: string | undefined;
		/** Can't be turned now: faded, and out of the keyboard's and a gamepad's reach. */
		disabled?: boolean;
		/** What a press asked is on its way. */
		busy?: boolean;
	} = $props();
</script>

<button
	{id}
	type="button"
	class="switch"
	role="switch"
	aria-checked={on}
	aria-label={label}
	aria-labelledby={labelledby}
	aria-describedby={describedby}
	aria-busy={busy || undefined}
	{disabled}
	onclick={() => {
		if (!busy) onchange(!on);
	}}
>
	<span class="knob"></span>
</button>

<style>
	.switch {
		position: relative;
		box-sizing: border-box;
		flex: none;
		width: var(--ui-size-switch-width);
		height: var(--ui-size-switch-height);
		margin: 0;
		padding: 0;
		border: 0;
		border-radius: calc(var(--ui-size-switch-height) / 2);
		background: var(--ui-raised);
		box-shadow: inset 0 0 0 var(--ui-size-edge-thin) var(--ui-border);
		cursor: pointer;
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
		transition: background-color 150ms;
	}

	/* A finger's height to press, above and under the track. */
	.switch::before {
		content: '';
		position: absolute;
		inset: calc((var(--ui-size-switch-height) - var(--ui-size-touch)) / 2) 0;
	}

	.knob {
		position: absolute;
		top: var(--ui-space-1);
		left: var(--ui-space-1);
		width: calc(var(--ui-size-switch-height) - 2 * var(--ui-space-1));
		height: calc(var(--ui-size-switch-height) - 2 * var(--ui-space-1));
		border-radius: 50%;
		background: var(--ui-muted);
		transition: transform 150ms;
	}

	.switch[aria-checked='true'] {
		background: var(--ui-primary);
		box-shadow: none;
	}

	.switch[aria-checked='true'] .knob {
		background: var(--ui-sheet);
		transform: translateX(calc(var(--ui-size-switch-width) - var(--ui-size-switch-height)));
	}

	.switch[aria-busy='true'] {
		cursor: progress;
	}

	.switch:disabled {
		opacity: var(--ui-disabled);
		cursor: default;
	}

	.switch:focus {
		outline: var(--ui-size-ring) solid var(--ui-ring);
		outline-offset: var(--ui-size-ring-offset);
	}

	/* A click or a tap shows no ring, and the keyboard and a gamepad do (Button.svelte says how). */
	:global(html:not([data-gamepad])) .switch:focus:not(:focus-visible) {
		outline: none;
	}

	@media (prefers-reduced-motion: reduce) {
		.switch,
		.knob {
			transition: none;
		}
	}
</style>
