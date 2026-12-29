<script lang="ts">
	// The best ones, each with their place, their character, their name and their points, a guest's own
	// row lit on their phone. Its sizes come from its own type size, as an option's.
	import type { EventRanked } from '@partydita/protocol';
	import CharacterFlat from '../CharacterFlat.svelte';
	import { characterOf } from './look';
	import type { EventTranslate } from './texts';

	let {
		t,
		top,
		mine,
	}: {
		t: EventTranslate;
		top: readonly EventRanked[];
		/** The guest's own id, on their phone. */
		mine?: string;
	} = $props();
</script>

{#if top.length === 0}
	<p>{t('nobody')}</p>
{:else}
	<ol>
		{#each top as { id, name, points, place } (id)}
			<li class={{ mine: id === mine }}>
				<span class="place">{place}</span>
				<span class="face"><CharacterFlat character={characterOf(id)} /></span>
				<span class="name">{name}</span>
				<span class="points">
					{points === 1 ? t('pointsOne', { points }) : t('points', { points })}
				</span>
			</li>
		{/each}
	</ol>
{/if}

<style>
	p {
		color: var(--ui-muted);
		text-align: center;
	}

	ol {
		display: flex;
		flex-direction: column;
		gap: 0.3em;
		font-size: var(--ranking-size, 15px);
	}

	li {
		display: flex;
		align-items: center;
		gap: 0.6em;
		padding: 0.3em 0.8em;
		border-radius: 0.8em;
		background: var(--ui-surface);
	}

	.mine {
		background: var(--ui-primary);
		color: var(--ui-ink);
	}

	.place {
		flex: none;
		min-width: 1.3em;
		font-weight: 700;
		font-variant-numeric: tabular-nums;
		text-align: center;
	}

	.face {
		flex: none;
		width: 1.9em;
		height: 2.1em;
	}

	.name {
		flex: 1;
		min-width: 0;
		overflow: hidden;
		font-weight: 700;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.points {
		flex: none;
		font-variant-numeric: tabular-nums;
	}
</style>
