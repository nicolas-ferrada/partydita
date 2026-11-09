<script lang="ts">
	// A game's header, as the production client's: the phase's title big, with the round beside it;
	// under it a detail, as the round's category; and a row with the player's points at its start,
	// and the phase's timer and the rules' "?" at its end. A lead may stand before it all, beside
	// both rows, as the round's letter.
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
		/** Beside it, as the round. */
		aside?: string;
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
		<div class="top">
			<h2 class="title">
				{#if typeof title === 'string'}{title}{:else}{@render title()}{/if}
			</h2>
			{#if aside}
				<span class="aside">{aside}</span>
			{/if}
		</div>
		{#if detail}
			<div class="detail">{@render detail()}</div>
		{/if}
		<div class="tools">
			<div class="score">{@render score?.()}</div>
			<Timer {kit} {deadline} {clock} {urgentUnder} />
			{@render help?.()}
		</div>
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
