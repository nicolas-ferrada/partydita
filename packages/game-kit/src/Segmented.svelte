<script lang="ts" generics="Value">
	// A lobby's choice among a few, as the production client's segmented buttons: one row, the one
	// the room holds filled, none when it holds another. Each is a button, which a finger, the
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
		display: flex;
		width: 100%;
	}

	.segment {
		display: flex;
		flex: 1;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		min-width: 0;
		min-height: 40px;
		margin: 0 0 0 -1px;
		padding: 4px 12px;
		border: 1px solid var(--kit-outline);
		background: transparent;
		color: var(--kit-on-surface);
		font: inherit;
		font-weight: 500;
		line-height: 1.25;
		letter-spacing: 0.1px;
		text-align: center;
		cursor: pointer;
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	.tight .segment {
		padding: 4px;
	}

	.segment:first-child {
		margin-left: 0;
		border-radius: 20px 0 0 20px;
	}

	.segment:last-child {
		border-radius: 0 20px 20px 0;
	}

	.segment:only-child {
		border-radius: 20px;
	}

	.picked {
		background: var(--kit-picked);
		color: var(--kit-on-picked);
	}

	@media (hover: hover) {
		.segment:hover:not(.picked) {
			background: rgb(255 255 255 / 8%);
		}
	}

	.segment:active {
		background-image: linear-gradient(rgb(255 255 255 / 10%), rgb(255 255 255 / 10%));
	}

	.segment:focus {
		position: relative;
		outline: 3px solid #0b62d6;
		outline-offset: 2px;
	}

	:global(html:not([data-gamepad])) .segment:focus:not(:focus-visible) {
		outline: none;
	}
</style>
