<script lang="ts">
	// A game's header, in the theme's look: the phase's title, with the round as a chip at the end
	// of its row, or what the game draws there; under it, the round's category on its own line, with
	// its icon; and a row with the player's points at its start, and the phase's timer and the rules'
	// "?" at its end, where the game has any of them. A lead may stand before it all, beside its rows,
	// as the round's letter.
	// On a computer, on a phone turned sideways, whose height is short, and in a round of a match, whose
	// banner has the points and takes a row of its own over it, the same pieces lie in one row: the title, with the category under it, at its start; at its end, the round's chip or what
	// the game draws there, the timer, the points and the rules' "?", with what the game puts after it,
	// as the host's "End game".
	import type { ServerClock } from '@partydita/core';
	import type { Snippet } from 'svelte';
	import { floatGainsBeside } from './gainFloat';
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
		asRound = false,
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
		/** The game plays as a round of a match, whose banner is over it: one row on a phone too. */
		asRound?: boolean;
	} = $props();

	// With neither points, a timer nor a category, a second row would hold the rules' button alone: it
	// goes at the title's row's end, and what the game shows under the header gets the height.
	const oneRow = $derived(score === undefined && deadline === null && category === undefined);

	// The title keeps the room over the points' row: what the chip gains floats beside it.
	floatGainsBeside();
</script>

<div class={{ header: true, lean: asRound }}>
	{#if lead}
		<div class="lead">{@render lead()}</div>
	{/if}
	<div class={{ main: true, one: oneRow }}>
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

	.main {
		display: flex;
		flex: 1;
		flex-direction: column;
		min-width: 0;
	}

	.one {
		flex-direction: row;
		align-items: center;
		gap: var(--ui-space-2);
	}

	.one > .top {
		flex: 1;
		min-width: 0;
	}

	.one > .tools {
		flex: none;
		margin: 0 0 0 auto;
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

	/* On a computer, in a round, or on a phone turned sideways, but where the game's keys leave the
	   header half the width there, one row of three columns: the title over the category, taking what
	   the others leave; the round's chip or what the game draws there; and the tools, on a computer the
	   timer first, then the points, the rules' "?" and what the game puts after it. The title and the
	   category stand in the middle of the row's height, between two rows that share what's left of it,
	   and the others take all of it, each in its middle. Squeezed, the title wraps, even within a word,
	   and the tools wrap from their end, so that nothing is cut. */
	:global(
			:is(
				html[data-layout='computer'],
				html[data-sideways] .column:not(.side),
				html:not([data-sideways]) .header.lean
			)
		)
		.main {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto auto;
		grid-template-rows: 1fr auto auto 1fr;
		align-items: center;
		column-gap: var(--ui-space-2);
	}

	:global(
			:is(
				html[data-layout='computer'],
				html[data-sideways] .column:not(.side),
				html:not([data-sideways]) .header.lean
			)
		)
		.top {
		display: contents;
	}

	:global(
			:is(
				html[data-layout='computer'],
				html[data-sideways] .column:not(.side),
				html:not([data-sideways]) .header.lean
			)
		)
		.title {
		grid-area: 2 / 1;
		overflow-wrap: anywhere;
	}

	:global(
			:is(
				html[data-layout='computer'],
				html[data-sideways] .column:not(.side),
				html:not([data-sideways]) .header.lean
			)
		)
		.category {
		grid-area: 3 / 1;
	}

	:global(
			:is(
				html[data-layout='computer'],
				html[data-sideways] .column:not(.side),
				html:not([data-sideways]) .header.lean
			)
		)
		.round,
	:global(
			:is(
				html[data-layout='computer'],
				html[data-sideways] .column:not(.side),
				html:not([data-sideways]) .header.lean
			)
		)
		.drawn {
		grid-area: 1 / 2 / -1;
	}

	:global(
			:is(
				html[data-layout='computer'],
				html[data-sideways] .column:not(.side),
				html:not([data-sideways]) .header.lean
			)
		)
		.tools {
		grid-area: 1 / 3 / -1;
		justify-content: flex-end;
		gap: var(--ui-space-1) var(--ui-space-2);
		margin-top: 0;
	}

	:global(html[data-layout='computer']) .tools > :global(.timer) {
		order: -1;
	}

	:global(
			:is(
				html[data-layout='computer'],
				html[data-sideways] .column:not(.side),
				html:not([data-sideways]) .header.lean
			)
		)
		.score {
		flex: none;
	}

	/* On a phone turned sideways, the title no bigger than the row's controls. */
	:global(html[data-sideways]) .title {
		font: var(--ui-text-subheading);
	}

	/* There, in the row of a round's banner (Frame), which says the game and the round, the title has no
	   width of its own left: it's read, not seen, and the phase says what it asks for. */
	:global(html[data-sideways] [data-beside] .column:not(.side)) .title {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
</style>
