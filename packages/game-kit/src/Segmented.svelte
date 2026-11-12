<script lang="ts" generics="Value">
	// A lobby's choice among a few, in the design system's segmented choice: one row in a card's
	// fill, edged in raised, the one the room holds filled in the theme's primary with ink words, none
	// when it holds another. Each is a button, which a finger, the
	// keyboard and a gamepad's d-pad reach alike, and a press asks for it; the room decides.
	import type { Snippet } from 'svelte';

	let {
		label,
		choices,
		current,
		name,
		lang,
		tight = false,
		onpick,
		segment,
	}: {
		/** What it picks, for screen readers: a label that shows sits beside it. */
		label: string;
		choices: readonly Value[];
		/** The one the room holds, or undefined for none of them. */
		current: Value | undefined;
		/** A choice's name, where `segment` doesn't draw it. */
		name?: (choice: Value) => string;
		/** The language a choice's name is in, where it isn't the screen's, as a language's own name. */
		lang?: (choice: Value) => string;
		/** Less room on each side, for a row of five on a phone. */
		tight?: boolean;
		onpick: (choice: Value) => void;
		/** A choice drawn in more than its name, as a pace with its length. */
		segment?: Snippet<[choice: Value]>;
	} = $props();
</script>

<div class={{ segmented: true, tight }} role="group" aria-label={label}>
	{#each choices as choice, i (i)}
		<button
			type="button"
			class={{ segment: true, picked: choice === current }}
			aria-pressed={choice === current}
			lang={lang?.(choice)}
			onclick={() => onpick(choice)}
		>
			{#if segment}
				{@render segment(choice)}
			{:else}
				{name?.(choice) ?? String(choice)}
			{/if}
		</button>
	{/each}
</div>

<style>
	.segmented {
		box-sizing: border-box;
		display: flex;
		gap: var(--ui-space-1);
		width: 100%;
		padding: var(--ui-space-1);
		border-radius: var(--ui-radius-segmented);
		background: var(--ui-surface);
		box-shadow: inset 0 0 0 var(--ui-size-edge-thin) var(--ui-raised);
	}

	.segment {
		display: flex;
		flex: 1;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		min-width: 0;
		min-height: var(--ui-size-control-small);
		margin: 0;
		padding: var(--ui-space-1) var(--ui-space-3);
		border: 0;
		border-radius: var(--ui-radius-segment);
		background: transparent;
		color: var(--ui-muted);
		font: var(--ui-text-label);
		font-weight: 400;
		line-height: 1.25;
		text-align: center;
		cursor: pointer;
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	/* Never smaller than a finger, where the pointer is one. */
	@media (pointer: coarse) {
		.segment {
			min-height: max(var(--ui-size-control-small), var(--ui-size-touch));
		}
	}

	.tight .segment {
		padding: var(--ui-space-1);
	}

	.picked {
		background: var(--ui-primary);
		color: var(--ui-ink);
		font-weight: 700;
	}

	@media (hover: hover) {
		.segment:hover:not(.picked) {
			background: rgb(var(--ui-text-rgb) / 8%);
		}
	}

	.segment:active {
		background-image: linear-gradient(rgb(var(--ui-ink-rgb) / 10%), rgb(var(--ui-ink-rgb) / 10%));
	}

	.segment:focus {
		position: relative;
		outline: var(--ui-size-ring) solid var(--ui-ring);
		outline-offset: var(--ui-size-ring-offset);
	}

	:global(html:not([data-gamepad])) .segment:focus:not(:focus-visible) {
		outline: none;
	}
</style>
