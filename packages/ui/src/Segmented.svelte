<script lang="ts" generics="Value">
	// A choice among a few, side by side: a radio group, the one picked filled in the primary's yellow
	// with ink words. Each is a radio button under the segment drawn for it, so a finger, a mouse, the
	// keyboard (Tab to the picked one, the arrows to the next, which picks it) and a gamepad (the
	// d-pad to each, A to pick it) pick from it as from any. Whoever draws it decides what a pick
	// does, and says so back through `current`, the one that shows picked even while a pick takes a
	// while, as a language whose texts are on their way. Its name is for screen readers: a heading
	// over it, if it has one, is the screen's.
	import { keepCurrent } from './radios';

	let {
		choices,
		current,
		name,
		spoken,
		detail,
		lang,
		label,
		labelledby,
		disabled = false,
		onchange,
	}: {
		choices: readonly Value[];
		/** The one picked now, or undefined for none of them. */
		current: Value | undefined;
		/** A choice's name. */
		name: (choice: Value) => string;
		/**
		 * A choice's name in full, for screen readers, where the one that shows is short, as a
		 * language's: it starts with the short one, so that a voice saying what shows picks it.
		 */
		spoken?: ((choice: Value) => string | undefined) | undefined;
		/** A line under a choice's name, in smaller words, as about how long a pace plays. */
		detail?: ((choice: Value) => string | undefined) | undefined;
		/** The language a choice's name is in, where it isn't the screen's, as a language's own name. */
		lang?: ((choice: Value) => string | undefined) | undefined;
		/** What it picks, for screen readers, where no words that show name it. */
		label?: string | undefined;
		/** The id of the words that show and name it. */
		labelledby?: string | undefined;
		/** Can't be picked from now: faded, and out of the keyboard's and a gamepad's reach. */
		disabled?: boolean;
		/** A pick. */
		onchange: (choice: Value) => void;
	} = $props();

	const id = $props.id();
	let group: HTMLElement;
</script>

<div
	bind:this={group}
	class={{ segmented: true, faded: disabled }}
	role="radiogroup"
	aria-label={label}
	aria-labelledby={labelledby}
>
	{#each choices as choice, i (i)}
		{@const more = detail?.(choice)}
		<label class="segment" lang={lang?.(choice)}>
			<input
				type="radio"
				name={id}
				checked={choice === current}
				aria-label={spoken?.(choice)}
				{disabled}
				onchange={() => {
					onchange(choice);
					keepCurrent(group.querySelectorAll('input'), choices, current);
				}}
			/>
			<span class="face">
				{name(choice)}
				{#if more}
					<small>{more}</small>
				{/if}
			</span>
		</label>
	{/each}
</div>

<style>
	.segmented {
		box-sizing: border-box;
		display: grid;
		grid-auto-columns: minmax(0, 1fr);
		grid-auto-flow: column;
		gap: var(--ui-space-1);
		padding: var(--ui-space-1);
		border-radius: var(--ui-radius-segmented);
		background: var(--ui-surface);
		box-shadow: inset 0 0 0 var(--ui-size-edge-thin) var(--ui-raised);
	}

	.segment {
		position: relative;
		display: flex;
		cursor: pointer;
		-webkit-tap-highlight-color: transparent;
	}

	/* The radio itself is kept for the keyboard, screen readers and a gamepad's focus, over the
	   segment drawn for it, which a finger or a mouse presses through it. */
	input {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		margin: 0;
		opacity: 0;
		cursor: inherit;
	}

	.face {
		box-sizing: border-box;
		display: flex;
		flex: 1;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		min-height: var(--ui-size-control-small);
		padding: var(--ui-space-1) var(--ui-space-2);
		border-radius: var(--ui-radius-segment);
		color: var(--ui-muted);
		font: var(--ui-text-label);
		line-height: 1.2;
		text-align: center;
	}

	small {
		font: var(--ui-text-small);
		line-height: 1.2;
	}

	/* A finger's target, however short its name. */
	@media (pointer: coarse) {
		.face {
			min-width: var(--ui-size-touch);
			min-height: var(--ui-size-touch);
		}
	}

	@media (hover: hover) {
		input:not(:checked, :disabled):hover + .face {
			background: rgb(var(--ui-raised-rgb) / 50%);
		}
	}

	input:checked + .face {
		background: var(--ui-primary);
		color: var(--ui-ink);
	}

	.faded {
		opacity: var(--ui-disabled);
	}

	.faded .segment {
		cursor: default;
	}

	input:focus + .face {
		outline: var(--ui-size-ring) solid var(--ui-ring);
		outline-offset: var(--ui-size-ring-offset);
	}

	/* A click or a tap shows no ring, and the keyboard and a gamepad do (Button.svelte says how). */
	:global(html:not([data-gamepad])) input:focus:not(:focus-visible) + .face {
		outline: none;
	}
</style>
