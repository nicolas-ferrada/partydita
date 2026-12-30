<script module lang="ts">
	/**
	 * How an option stands: hidden while the question is read alone, open to a tap, the guest's own,
	 * beside the point, or, at the answer, the right one, the guest's wrong one, or any other, which
	 * loses its color and still reads.
	 */
	export type OptionLook = 'hidden' | 'open' | 'mine' | 'dimmed' | 'right' | 'wrong' | 'other';

	const LETTERS = ['A', 'B', 'C', 'D'] as const;
</script>

<script lang="ts">
	// One of a question's options, in the colors the games' answer tiles have, as a key to press: the
	// gradient of its place over a deeper edge, its letter in a white disc and its words in ink. Its
	// state never shows by color alone: a mark goes with each ring. Its sizes come from its own type
	// size, so that the big screen draws the same one larger. At the answer, the big screen adds how
	// many chose it, and fills it by their share.
	import { Icon } from '@partydita/ui';
	import type { EventTranslate } from './texts';

	let {
		t,
		place,
		text,
		look,
		count,
		share = 0,
		onpick,
	}: {
		t: EventTranslate;
		/** Its place, from 0. */
		place: number;
		text: string;
		look: OptionLook;
		/** How many chose it, on the big screen's answer. */
		count?: number;
		/** Their share of everyone who answered, from 0 to 1. */
		share?: number;
		/** The guest picks it, only while it's open. */
		onpick?: () => void;
	} = $props();

	const letter = $derived(LETTERS[place % LETTERS.length]);
	const says = $derived(
		[
			`${letter}. ${text}`,
			look === 'right'
				? t('rightAnswer')
				: look === 'mine' || look === 'wrong'
					? t('yourAnswer')
					: '',
			count === undefined ? '' : t('chose', { count }),
		]
			.filter(Boolean)
			.join('. '),
	);
</script>

{#snippet inside()}
	{#if count !== undefined}
		<span class="fill"><span class="share" style:transform="scaleX({share})"></span></span>
	{/if}
	<span class="letter">{letter}</span>
	<span class="text">{text}</span>
	{#if count !== undefined}<span class="count">{count}</span>{/if}
	{#if look === 'right' || look === 'mine'}<Icon name="check" />{/if}
	{#if look === 'wrong'}<Icon name="close" />{/if}
{/snippet}

{#if look === 'hidden'}
	<div class="tile hidden" aria-hidden="true"><span class="letter">{letter}</span></div>
{:else if onpick}
	<button
		type="button"
		class={['tile', look]}
		style:--fill="var(--ui-option-{(place % LETTERS.length) + 1})"
		aria-label={says}
		aria-pressed={look === 'mine'}
		aria-disabled={look !== 'open'}
		onclick={() => {
			if (look === 'open') onpick();
		}}
	>
		{@render inside()}
	</button>
{:else}
	<div
		class={['tile', look]}
		style:--fill="var(--ui-option-{(place % LETTERS.length) + 1})"
		role="img"
		aria-label={says}
	>
		{@render inside()}
	</div>
{/if}

<style>
	.tile {
		position: relative;
		box-sizing: border-box;
		display: flex;
		align-items: center;
		gap: 0.7em;
		width: 100%;
		min-height: 3.75em;
		padding: 0.6em 0.9em;
		border: 0;
		border-radius: 1.1em;
		background: var(--fill);
		box-shadow: var(--edge);
		color: var(--ui-ink);
		font: 600 var(--tile-size, 18px) / 1.2 var(--event-font);
		text-align: start;
		--edge: inset 0 -0.3em 0 rgb(var(--ui-prop-ink-rgb) / 24%);
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	/* Its words stand over the edge, in the middle of its face. */
	.tile > :global(*) {
		position: relative;
		top: -0.15em;
	}

	.hidden {
		background: rgb(var(--ui-surface-rgb) / 70%);
	}

	.hidden .letter {
		opacity: 0.22;
	}

	.fill {
		position: absolute;
		inset: 0;
		top: 0;
		overflow: hidden;
		border-radius: inherit;
	}

	.share {
		display: block;
		height: 100%;
		background: rgb(var(--ui-text-rgb) / 13%);
		transform-origin: left;
		animation: grow 0.8s cubic-bezier(0.215, 0.61, 0.355, 1);
	}

	@keyframes grow {
		from {
			transform: scaleX(0);
		}
	}

	.letter {
		display: grid;
		flex: none;
		place-items: center;
		width: 1.9em;
		height: 1.9em;
		border-radius: 50%;
		background: var(--ui-letter);
		line-height: 1;
	}

	.text {
		flex: 1;
		min-width: 0;
		overflow-wrap: anywhere;
	}

	.count {
		flex: none;
		min-width: 1.4em;
		padding: 0.2em 0.5em;
		border-radius: 0.6em;
		background: var(--ui-letter);
		font-variant-numeric: tabular-nums;
		text-align: center;
	}

	.tile :global(.icon) {
		width: 1.5em;
		height: 1.5em;
		stroke-width: 3;
	}

	.other {
		background: var(--ui-surface);
		color: var(--ui-text);
	}

	.other .letter,
	.other .count {
		color: var(--ui-ink);
	}

	.dimmed {
		opacity: var(--ui-disabled);
	}

	/* The rings, out of the tile's edge, over the sky. */
	.mine,
	.right,
	.wrong {
		box-shadow:
			var(--edge),
			0 0 0 0.18em var(--ui-sky-top),
			0 0 0 0.4em var(--tone);
	}

	.mine {
		--tone: var(--ui-selected);
	}

	.right {
		--tone: var(--ui-success);
	}

	.wrong {
		--tone: var(--ui-danger);
	}

	button.open {
		cursor: pointer;
	}

	/* Pressed, it goes down over its edge. */
	button.open:active {
		transform: translateY(0.14em) scale(0.985);
		--edge: inset 0 -0.1em 0 rgb(var(--ui-prop-ink-rgb) / 24%);
	}

	.mine,
	.right {
		animation: pop 0.35s cubic-bezier(0.175, 0.885, 0.32, 1.275);
	}

	@keyframes pop {
		from {
			transform: scale(0.95);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.mine,
		.right,
		.share {
			animation: none;
		}
	}

	@media (hover: hover) {
		button.open:hover {
			filter: brightness(1.08);
		}
	}

	button:focus-visible,
	:global(html[data-gamepad]) button:focus {
		outline: var(--ui-size-ring) solid var(--ui-ring);
		outline-offset: var(--ui-size-ring-offset);
	}
</style>
