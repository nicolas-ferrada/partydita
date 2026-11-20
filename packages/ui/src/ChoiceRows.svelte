<script lang="ts" generics="Value">
	// A choice among several, one under the other, as a setting's levels: a radio group drawn as a
	// group of rows (Rows.svelte), the one picked in bold with a check at its end. Each is a radio
	// button under the row drawn for it, so a finger, a mouse, the keyboard (Tab to the picked one,
	// the arrows to the next, which picks it) and a gamepad (the d-pad to each, A to pick it) pick
	// from it as from the segmented choice (Segmented.svelte), for choices too many or too long to
	// sit side by side. Whoever draws it decides what a pick does, and says so back through
	// `current`, the one that shows picked even while a pick takes a while. Its name is for screen
	// readers: a heading over it, if it has one, is the screen's.
	import Icon from './Icon.svelte';
	import { keepCurrent } from './radios';

	let {
		choices,
		current,
		name,
		detail,
		lang,
		label,
		labelledby,
		onchange,
	}: {
		choices: readonly Value[];
		/** The one picked now, or undefined for none of them. */
		current: Value | undefined;
		/** A choice's name. */
		name: (choice: Value) => string;
		/** A line under a choice's name, in smaller, quieter words, as what a level does. */
		detail?: ((choice: Value) => string | undefined) | undefined;
		/** The language a choice's name is in, where it isn't the screen's, as a language's own name. */
		lang?: ((choice: Value) => string | undefined) | undefined;
		/** What it picks, for screen readers, where no words that show name it. */
		label?: string | undefined;
		/** The id of the words that show and name it. */
		labelledby?: string | undefined;
		/** A pick. */
		onchange: (choice: Value) => void;
	} = $props();

	const id = $props.id();
	let group: HTMLElement;
</script>

<div
	bind:this={group}
	class="choices"
	role="radiogroup"
	aria-label={label}
	aria-labelledby={labelledby}
>
	{#each choices as choice, i (i)}
		{@const more = detail?.(choice)}
		{@const picked = choice === current}
		<label class="choice">
			<input
				type="radio"
				name={id}
				checked={picked}
				onchange={() => {
					onchange(choice);
					keepCurrent(group.querySelectorAll('input'), choices, current);
				}}
			/>
			<span class="face">
				<span class="words">
					<span class="name" lang={lang?.(choice)}>{name(choice)}</span>
					{#if more}
						<span class="detail">{more}</span>
					{/if}
				</span>
				{#if picked}
					<span class="check"><Icon name="check" small /></span>
				{/if}
			</span>
		</label>
	{/each}
</div>

<style>
	.choices {
		display: flex;
		flex-direction: column;
		border-radius: var(--ui-radius-group);
		background: var(--ui-surface);
		color: var(--ui-text);
	}

	.choice {
		position: relative;
		display: flex;
		cursor: pointer;
		-webkit-tap-highlight-color: transparent;
	}

	.choice:not(:last-child) {
		border-bottom: var(--ui-size-divider) solid var(--ui-raised);
	}

	/* The radio itself is kept for the keyboard, screen readers and a gamepad's focus, over the row
	   drawn for it, which a finger or a mouse presses through it. */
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
		align-items: center;
		gap: var(--ui-space-3);
		min-height: var(--ui-size-row);
		padding: var(--ui-space-2) var(--ui-space-4);
		font: var(--ui-text-option);
	}

	/* The group's corners, so that a ring or a mouse's shade on its first or last row follows them. */
	.choice:first-child .face {
		border-top-left-radius: var(--ui-radius-group);
		border-top-right-radius: var(--ui-radius-group);
	}

	.choice:last-child .face {
		border-bottom-left-radius: var(--ui-radius-group);
		border-bottom-right-radius: var(--ui-radius-group);
	}

	.words {
		display: flex;
		flex: 1;
		flex-direction: column;
		min-width: 0;
	}

	.detail {
		color: var(--ui-muted);
		font: var(--ui-text-small);
	}

	/* Picked: its name in bold, and its check in the primary's yellow, as a picked segment's fill. */
	input:checked + .face .name {
		font-weight: 700;
	}

	.check {
		display: flex;
		flex: none;
		color: var(--ui-primary);
	}

	/* Darker under a mouse, which only raises the contrast of its words, as a row's. */
	@media (hover: hover) {
		input:not(:checked):hover + .face {
			background: rgb(var(--ui-sheet-rgb) / 50%);
		}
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
