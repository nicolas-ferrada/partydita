<script lang="ts">
	// A game's button, in the design system's looks: the primary, the screen's one main action, filled
	// in the theme's primary with ink words, as wide as its column; the secondary, any lesser action,
	// filled in raised with the theme's words; a link, its words alone, underlined, for a sheet, a card
	// or the sky's top half; and danger, filled with ink words, only for what can't be undone. One of
	// a pair of equal weight, as 21's Hit and Stand, is the secondary whatever its look, an equal share
	// of the row, so that the screen never leans the player's choice. An icon may stand before its
	// words. Ringed when the keyboard or a gamepad reaches it, and faded as anything that can't be
	// used while it can't be pressed: out of their reach, or within it while it waits, so that the
	// focus doesn't drop off a button that soon takes a press again. Marked by its place where each
	// round draws it anew, for the focus to come back.
	import type { Snippet } from 'svelte';
	import { fitScale } from './fit';
	import Icon from './Icon.svelte';
	import type { IconShape } from './icons';

	let {
		onclick,
		children,
		look = 'primary',
		small = false,
		paired = false,
		icon,
		narrow = false,
		disabled = false,
		waiting = false,
		place,
		describedby,
	}: {
		onclick: () => void;
		children: Snippet;
		/**
		 * How it looks: the screen's main action (`primary`), a lesser one (`secondary`), words alone
		 * (`link`), or one that can't be undone (`danger`).
		 */
		look?: 'primary' | 'secondary' | 'link' | 'danger';
		/** A smaller control, as beside a game's title, though never smaller than a finger. */
		small?: boolean;
		/**
		 * One of two equal actions side by side, as 21's Hit and Stand: the secondary whatever its look,
		 * an equal share of the row it's in, its words on one line that shrinks to fit rather than
		 * wraps.
		 */
		paired?: boolean;
		/** Before its words. */
		icon?: IconShape;
		/** As wide as its words, as beside a field, rather than as wide as its column. */
		narrow?: boolean;
		/** Can't be pressed now: faded, and out of the keyboard's and a gamepad's reach. */
		disabled?: boolean;
		/**
		 * Can't be pressed yet, as the host's "Next" while an award's drumroll plays: faded, and
		 * unavailable to screen readers, but it keeps the focus and the keyboard's and a gamepad's
		 * reach, and a press does nothing.
		 */
		waiting?: boolean;
		/**
		 * Its place among a round's controls, which each round draws anew, as a hand's Hit and Stand:
		 * the focus that comes back to its place finds it by it (`placeFocus('data-place')`).
		 */
		place?: string;
		/** The id of a text that says more about it. */
		describedby?: string;
	} = $props();

	const drawn = $derived(paired ? 'secondary' : look);

	// A paired action's room inside it, and its words' own width, which are drawn smaller to fit it.
	// That width is a layout width, so the scale drawn on the words never feeds back into it.
	let room = $state(0);
	let natural = $state(0);
	const scale = $derived(fitScale(natural, room));
</script>

{#snippet content()}
	{#if icon}
		<Icon {icon} size={18} />
	{/if}
	{@render children()}
{/snippet}

<button
	type="button"
	class={[
		'button',
		drawn,
		{
			small,
			iconed: icon !== undefined && !paired,
			narrow,
			paired,
			dimmed: disabled || waiting,
		},
	]}
	aria-describedby={describedby}
	data-place={place}
	aria-disabled={waiting ? 'true' : undefined}
	{disabled}
	onclick={() => {
		if (!waiting) onclick();
	}}
>
	{#if paired}
		<span class="room" bind:clientWidth={room}>
			<span
				class="fit"
				bind:offsetWidth={natural}
				style:transform={scale < 1 ? `scale(${scale})` : undefined}
			>
				{@render content()}
			</span>
		</span>
	{:else}
		{@render content()}
	{/if}
</button>

<style>
	.button {
		box-sizing: border-box;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 100%;
		min-height: var(--ui-size-control);
		margin: 0;
		padding: 0 var(--ui-space-5);
		border: 0;
		border-radius: var(--ui-radius-button);
		background: transparent;
		color: var(--ui-text);
		font: var(--ui-text-button);
		line-height: 1.25;
		text-align: center;
		cursor: pointer;
		/* No double-tap zoom, so a tap acts at once. */
		touch-action: manipulation;
		/* The press itself answers a tap, so the browser's square flash isn't needed. */
		-webkit-tap-highlight-color: transparent;
	}

	.primary {
		background-color: var(--ui-primary);
		color: var(--ui-ink);
	}

	.secondary {
		background-color: var(--ui-raised);
		color: var(--ui-text);
	}

	.danger {
		background-color: var(--ui-danger);
		color: var(--ui-ink);
	}

	/* Words alone, as wide as they are, with room around them for a finger. */
	.link {
		padding: 0 var(--ui-space-1);
		color: var(--ui-link);
		font: var(--ui-text-button-small);
		text-decoration: underline;
		text-underline-offset: var(--ui-size-underline);
	}

	.small {
		min-height: var(--ui-size-control-small);
		padding: 0 var(--ui-space-4);
		border-radius: var(--ui-radius-button-small);
		font: var(--ui-text-button-small);
	}

	.small.link {
		padding: 0 var(--ui-space-1);
	}

	/* Never smaller than a finger, where the pointer is one. */
	@media (pointer: coarse) {
		.small {
			min-height: max(var(--ui-size-control-small), var(--ui-size-touch));
		}
	}

	/* An icon before the words, 8px from them. */
	.iconed {
		gap: var(--ui-space-2);
	}

	/* One of two equal actions: an equal share of its row, 4px inside at its sides. */
	.paired {
		flex: 1 1 0;
		min-width: 0;
		padding: 0 var(--ui-space-1);
	}

	/* Its room, the whole of its inside, with the words in its middle. */
	.room {
		display: flex;
		flex: 1 1 0;
		justify-content: center;
		min-width: 0;
	}

	/* The words, after the icon where there is one, on one line, scaled from their middle to fit. */
	.fit {
		display: inline-flex;
		flex-shrink: 0;
		gap: var(--ui-space-2);
		align-items: center;
		white-space: nowrap;
	}

	/* As wide as its column, up to the production client's, and centered in a wider one. */
	.button:not(.narrow):not(.paired) {
		display: flex;
		max-width: var(--kit-piece);
		margin-inline: auto;
	}

	.narrow {
		width: auto;
		min-width: 96px;
	}

	.link.narrow {
		min-width: 0;
	}

	/* A press's shade: ink over a bright fill, the theme's words over raised, and a thicker line
	   under a link. */
	@media (hover: hover) {
		.primary:hover:not(.dimmed),
		.danger:hover:not(.dimmed) {
			background-image: linear-gradient(rgb(var(--ui-ink-rgb) / 8%), rgb(var(--ui-ink-rgb) / 8%));
		}

		.secondary:hover:not(.dimmed) {
			background-image: linear-gradient(rgb(var(--ui-text-rgb) / 8%), rgb(var(--ui-text-rgb) / 8%));
		}

		.link:hover:not(.dimmed) {
			text-decoration-thickness: 2px;
		}
	}

	.primary:active:not(.dimmed),
	.danger:active:not(.dimmed) {
		background-image: linear-gradient(rgb(var(--ui-ink-rgb) / 12%), rgb(var(--ui-ink-rgb) / 12%));
	}

	.secondary:active:not(.dimmed) {
		background-image: linear-gradient(rgb(var(--ui-text-rgb) / 12%), rgb(var(--ui-text-rgb) / 12%));
	}

	/* The one look of what can't be used. */
	.dimmed {
		opacity: var(--ui-disabled);
		cursor: default;
	}

	.button:focus {
		outline: var(--ui-size-ring) solid var(--ui-ring);
		outline-offset: var(--ui-size-ring-offset);
	}

	/* A click or a tap shows no ring, and the keyboard and a gamepad do, as on every button. */
	:global(html:not([data-gamepad])) .button:focus:not(:focus-visible) {
		outline: none;
	}
</style>
