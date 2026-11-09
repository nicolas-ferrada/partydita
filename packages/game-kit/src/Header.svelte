<script lang="ts">
	// A game's header, as the production client's: the phase's title big, with the round beside it,
	// or what the game draws there, as the question's category; under it a detail, as the round's
	// category; and a row with the player's points at its start, and the phase's timer and the rules'
	// "?" at its end, where the game has any of them. A lead may stand before it all, beside both rows,
	// as the round's letter.
	import type { ServerClock } from '@partydita/core';
	import type { Snippet } from 'svelte';
	import { TICK_UNDER_SECONDS } from './sound';
	import type { KitTranslate } from './texts';
	import Timer from './Timer.svelte';

	let {
		kit,
		title,
		aside,
		deadline,
		clock,
		urgentUnder = TICK_UNDER_SECONDS,
		lead,
		detail,
		score,
		help,
	}: {
		kit: KitTranslate;
		/**
		 * The phase's title: its words, or what the game draws in their place, as whose turn it is,
		 * with their portrait.
		 */
		title: string | Snippet;
		/** At the end of its row: its words, as the round, or what the game draws, as a category's chip. */
		aside?: string | Snippet;
		/** When the phase closes, on the server's clock, or null. */
		deadline: number | null;
		clock: ServerClock;
		/** Under how many seconds left the timer turns urgent, as the phase's ticking does. */
		urgentUnder?: number;
		/** Before the title and the rows under it, beside them all, as the round's letter. */
		lead?: Snippet;
		/** Under the title, as the round's category. */
		detail?: Snippet;
		/** At the start of the last row: the player's points. */
		score?: Snippet;
		/** At its end: the rules' "?". */
		help?: Snippet;
	} = $props();
</script>

<div class="header">
	{#if lead}
		<div class="lead">{@render lead()}</div>
	{/if}
	<div class="main">
		<div class={{ top: true, middle: typeof aside === 'function' }}>
			<h2 class="title">
				{#if typeof title === 'string'}{title}{:else}{@render title()}{/if}
			</h2>
			{#if typeof aside === 'function'}
				<div class="drawn">{@render aside()}</div>
			{:else if aside}
				<span class="aside">{aside}</span>
			{/if}
		</div>
		{#if detail}
			<div class="detail">{@render detail()}</div>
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
		gap: 12px;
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

	.top {
		display: flex;
		align-items: baseline;
		gap: 8px;
	}

	.title {
		flex: 1;
		min-width: 0;
		margin: 0;
		font-size: 18px;
		font-weight: 800;
		line-height: 1.43;
	}

	.aside {
		flex: none;
		font-weight: 700;
	}

	/* What the game draws there stands in the middle of the row's height, as the title does beside it,
	   as the production client's row; it gives up its width only where the row has less than it. */
	.top.middle {
		align-items: center;
	}

	.drawn {
		display: flex;
		flex: 0 1 auto;
		min-width: 0;
	}

	.detail {
		display: flex;
		align-items: center;
		gap: 6px;
		min-width: 0;
	}

	/* The row wraps rather than squeeze the points: the controls that don't fit go to a second line. */
	.tools {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0 4px;
		margin-top: 4px;
		min-height: 40px;
	}

	/* The points keep their whole width; only a row narrower than the chip itself clips them. */
	.score {
		display: flex;
		flex: 1 0 auto;
		max-width: 100%;
		min-width: 0;
	}
</style>
