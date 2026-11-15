<script lang="ts">
	// A game's header, in the theme's look: the phase's title, with the round as a chip at the end
	// of its row, or what the game draws there; under it, the round's category on its own line, with
	// its icon; and a row with the player's points at its start, and the phase's timer and the rules'
	// "?" at its end, where the game has any of them. A lead may stand before it all, beside its rows,
	// as the round's letter.
	// On a computer, the same pieces lie in one row: the title, with the category under it, at its
	// start; at its end, the round's chip or what the game draws there, the timer, the points and the
	// rules' "?", with what the game puts after it, as the host's "End game".
	// It lends the app places at its row's very start and its very end, around all of the rest, which
	// the app moves the page's own controls into, as the way back, where the page is laid out for it.
	import type { ServerClock } from '@partydita/core';
	import type { Snippet } from 'svelte';
	import { floatGainsBeside } from './gainFloat';
	import { lendHeaderEnds } from './headerEnds.svelte';
	import Icon from './Icon.svelte';
	import type { IconShape } from './icons';
	import { TICK_UNDER_SECONDS } from './sound';
	import type { KitTranslate } from './texts';
	import Timer from './Timer.svelte';

	let {
		kit,
		title,
		aside,
		category,
		deadline,
		clock,
		urgentUnder = TICK_UNDER_SECONDS,
		lead,
		score,
		help,
	}: {
		kit: KitTranslate;
		/**
		 * The phase's title: its words, or what the game draws in their place, as whose turn it is,
		 * with their portrait. Null for none, as for a game played as a round whose title is its
		 * count: the aside then keeps to the row's end, and with neither, the row goes. An empty one
		 * keeps its place, as while the game can't read its view.
		 */
		title: string | Snippet | null;
		/** At the end of its row: its words, as the round, in a chip, or what the game draws there. */
		aside?: string | Snippet;
		/** The round's category, on its own line under the title: its icon and its name. */
		category?: { readonly icon: IconShape; readonly name: string } | undefined;
		/** When the phase closes, on the server's clock, or null. */
		deadline: number | null;
		clock: ServerClock;
		/** Under how many seconds left the timer turns urgent, as the phase's ticking does. */
		urgentUnder?: number;
		/** Before the title and the rows under it, beside them all, as the round's letter. */
		lead?: Snippet;
		/** At the start of the last row: the player's points. */
		score?: Snippet;
		/** At its end: the rules' "?". */
		help?: Snippet;
	} = $props();

	// The title keeps the room over the points' row: what the chip gains floats beside it.
	floatGainsBeside();

	// Its places for the page's own controls, as the frame over it tells them.
	const ends = lendHeaderEnds();
</script>

<div class={{ header: true, around: ends.used }}>
	<div class="ends" {@attach ends.start}></div>
	{#if lead}
		<div class="lead">{@render lead()}</div>
	{/if}
	<div class="main">
		{#if title !== null || aside}
			<div class="top">
				{#if title !== null}
					<h2 class="title">
						{#if typeof title === 'string'}{title}{:else}{@render title()}{/if}
					</h2>
				{/if}
				{#if typeof aside === 'function'}
					<div class="drawn">{@render aside()}</div>
				{:else if aside}
					<span class="round">{aside}</span>
				{/if}
			</div>
		{/if}
		{#if category}
			<p class="category">
				<Icon icon={category.icon} size={16} />
				<span class="name">{category.name}</span>
			</p>
		{/if}
		<!-- A header with nothing for it, as the night's awards', leaves no empty row under the title. -->
		{#if score || help || deadline !== null}
			<div class="tools">
				<div class="score">{@render score?.()}</div>
				<Timer {kit} {deadline} {clock} {urgentUnder} />
				{@render help?.()}
			</div>
		{/if}
	</div>
	<div class="ends" {@attach ends.end}></div>
</div>

<style>
	/* The lead, where there's one, stands in the middle of the rows' height, 12px from them. */
	.header {
		display: flex;
		align-items: center;
		gap: var(--ui-space-3);
	}

	.lead {
		display: flex;
		flex: none;
	}

	/* The places for the page's own controls, at either end, out of the way while the app keeps them
	   elsewhere; with them, in the middle of the rows' height and never squeezed: the rest gives up
	   its width first. */
	.ends {
		display: flex;
		flex: none;
		align-items: center;
		gap: var(--ui-space-2);
	}

	.ends:empty {
		display: none;
	}

	.main {
		display: flex;
		flex: 1;
		flex-direction: column;
		min-width: 0;
	}

	/* The title and, at the row's end, the round's chip or what the game draws there, each in the
	   middle of the row's height; without a title, the aside keeps to the row's end. */
	.top {
		display: flex;
		justify-content: flex-end;
		align-items: center;
		gap: var(--ui-space-2);
	}

	.title {
		flex: 1;
		min-width: 0;
		margin: 0;
		font: var(--ui-text-heading);
	}

	.round {
		display: inline-flex;
		flex: none;
		align-items: center;
		box-sizing: border-box;
		height: var(--ui-size-chip);
		padding: 0 var(--ui-space-3);
		border-radius: var(--ui-radius-chip);
		background: var(--ui-raised);
		color: var(--ui-text);
		font: var(--ui-text-chip);
		white-space: nowrap;
	}

	/* What the game draws there gives up its width only where the row has less than it. */
	.drawn {
		display: flex;
		flex: 0 1 auto;
		min-width: 0;
	}

	/* On its own line, quieter, cut short where it doesn't fit. */
	.category {
		display: flex;
		align-items: center;
		gap: var(--ui-space-1);
		min-width: 0;
		margin: var(--ui-space-1) 0 0;
		color: var(--ui-muted);
		font: var(--ui-text-small);
	}

	.name {
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	/* The row wraps rather than squeeze the points: the controls that don't fit go to a second line.
	   As tall as the rules' round button. Alone in the header, it starts at its top. */
	.tools {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0 var(--ui-space-2);
		margin-top: var(--ui-space-1);
		min-height: var(--ui-size-round);
	}

	.tools:first-child {
		margin-top: 0;
	}

	/* The points keep their whole width; only a row narrower than the chip itself clips them. */
	.score {
		display: flex;
		flex: 1 0 auto;
		max-width: 100%;
		min-width: 0;
	}

	/* On a computer, one row of three columns: the title over the category, taking what the others
	   leave; the round's chip or what the game draws there; and the tools, the timer first, then the
	   points, the rules' "?" and what the game puts after it. The title and the category stand in the
	   middle of the row's height, between two rows that share what's left of it, and the others take
	   all of it, each in its middle. Squeezed, the title wraps, even within a word, and the tools wrap
	   from their end, so that nothing is cut. */
	:global(html[data-layout='computer']) .main {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto auto;
		grid-template-rows: 1fr auto auto 1fr;
		align-items: center;
		column-gap: var(--ui-space-2);
	}

	/* With the page's own controls around it, which take their whole width, the title keeps room for
	   a word or two, as the Zapping's banner keeps its round's, and the tools wrap before it does. */
	:global(html[data-layout='computer']) .around .main {
		grid-template-columns: minmax(min(7.5rem, 100%), 1fr) auto auto;
	}

	:global(html[data-layout='computer']) .top {
		display: contents;
	}

	:global(html[data-layout='computer']) .title {
		grid-area: 2 / 1;
		overflow-wrap: anywhere;
	}

	:global(html[data-layout='computer']) .category {
		grid-area: 3 / 1;
	}

	:global(html[data-layout='computer']) .round,
	:global(html[data-layout='computer']) .drawn {
		grid-area: 1 / 2 / -1;
	}

	:global(html[data-layout='computer']) .tools {
		grid-area: 1 / 3 / -1;
		justify-content: flex-end;
		gap: var(--ui-space-1) var(--ui-space-2);
		margin-top: 0;
	}

	:global(html[data-layout='computer']) .tools > :global(.timer) {
		order: -1;
	}

	:global(html[data-layout='computer']) .score {
		flex: none;
	}
</style>
