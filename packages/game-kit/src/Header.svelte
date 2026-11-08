<script lang="ts">
	// A game's header, as the production client's: the phase's title big, with the round beside it;
	// under it a detail, as the round's category; and a row with the player's points at its start,
	// and the phase's timer and the rules' "?" at its end.
	import type { ServerClock } from '@partydita/core';
	import type { Snippet } from 'svelte';
	import type { KitTranslate } from './texts';
	import Timer from './Timer.svelte';

	let {
		kit,
		title,
		aside,
		deadline,
		clock,
		detail,
		score,
		help,
	}: {
		kit: KitTranslate;
		/** The phase's title. */
		title: string;
		/** Beside it, as the round. */
		aside?: string;
		/** When the phase closes, on the server's clock, or null. */
		deadline: number | null;
		clock: ServerClock;
		/** Under the title, as the round's category. */
		detail?: Snippet;
		/** At the start of the last row: the player's points. */
		score?: Snippet;
		/** At its end: the rules' "?". */
		help?: Snippet;
	} = $props();
</script>

<div class="header">
	<div class="top">
		<h2 class="title">{title}</h2>
		{#if aside}
			<span class="aside">{aside}</span>
		{/if}
	</div>
	{#if detail}
		<div class="detail">{@render detail()}</div>
	{/if}
	<div class="tools">
		<div class="score">{@render score?.()}</div>
		<Timer {kit} {deadline} {clock} />
		{@render help?.()}
	</div>
</div>

<style>
	.header {
		display: flex;
		flex-direction: column;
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

	.tools {
		display: flex;
		align-items: center;
		gap: 4px;
		margin-top: 4px;
		min-height: 40px;
	}

	.score {
		display: flex;
		flex: 1;
		min-width: 0;
	}
</style>
