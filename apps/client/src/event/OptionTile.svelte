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
	// One of a question's options, as the games' answer tiles draw them: the gradient of its place, its
	// letter in a white disc and its words in ink. Its state never shows by color alone: a mark goes
	// with each ring. Its sizes come from its own type size, so that the big screen draws the same one
	// larger. At the answer, the big screen adds how many chose it.
	import { Icon } from '@partydita/ui';
	import type { EventTranslate } from './texts';

	let {
		t,
		place,
		text,
		look,
		count,
		onpick,
	}: {
		t: EventTranslate;
		/** Its place, from 0. */
		place: number;
		text: string;
		look: OptionLook;
		/** How many chose it, on the big screen's answer. */
		count?: number;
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
	<span class="letter">{letter}</span>
	<span class="text">{text}</span>
	{#if count !== undefined}<span class="count">{count}</span>{/if}
	{#if look === 'right' || look === 'mine'}<Icon name="check" />{/if}
	{#if look === 'wrong'}<Icon name="close" />{/if}
{/snippet}

{#if look === 'hidden'}
	<div class="tile hidden" aria-hidden="true"></div>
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
		color: var(--ui-ink);
		font-family: inherit;
		font-size: var(--tile-size, 17px);
		line-height: 1.25;
		text-align: start;
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	.hidden {
		background: var(--ui-surface);
	}

	.letter {
		display: grid;
		flex: none;
		place-items: center;
		width: 1.9em;
		height: 1.9em;
		border-radius: 50%;
		background: var(--ui-letter);
		font-weight: 700;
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
		font-weight: 700;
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
			0 0 0 0.18em var(--ui-sky-middle),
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

	button.open:active {
		transform: scale(0.97);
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
