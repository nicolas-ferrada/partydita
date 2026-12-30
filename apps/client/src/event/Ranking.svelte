<script lang="ts">
	// The best ones, each with their place, the first three's on a medal, their character, their name
	// and their points, a guest's own row lit on their phone. They come in one after another. Its
	// sizes come from its own type size, as an option's.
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
		{#each top as { id, name, points, place }, i (id)}
			<li class={{ mine: id === mine }} style:--turn={i}>
				<span class={['place', place <= 3 && `medal-${place}`]}>{place}</span>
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
		padding: var(--ranking-pad, 0.25em) 0.9em var(--ranking-pad, 0.25em) 0.5em;
		border-radius: 1em;
		background: rgb(var(--ui-surface-rgb) / 82%);
		animation: come 0.4s cubic-bezier(0.215, 0.61, 0.355, 1) backwards;
		animation-delay: calc(var(--turn) * 45ms);
	}

	@keyframes come {
		from {
			transform: translateX(1.6em);
			opacity: 0;
		}
	}

	.mine {
		background: var(--ui-primary);
		color: var(--ui-ink);
	}

	.place {
		display: grid;
		flex: none;
		place-items: center;
		width: 1.75em;
		height: 1.75em;
		border-radius: 50%;
		font-family: var(--event-font);
		font-weight: 600;
		font-variant-numeric: tabular-nums;
		line-height: 1;
	}

	.medal-1,
	.medal-2,
	.medal-3 {
		box-shadow: inset 0 0 0 0.14em rgb(var(--ui-text-rgb) / 55%);
		color: var(--ui-ink);
	}

	.medal-1 {
		background: var(--ui-primary);
	}

	.medal-2 {
		background: var(--ui-muted);
	}

	.medal-3 {
		background: var(--ui-accent-orange);
	}

	.mine .place {
		background: var(--ui-text);
	}

	.face {
		flex: none;
		width: 1.95em;
		height: 2.2em;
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

	@media (prefers-reduced-motion: reduce) {
		li {
			animation: none;
		}
	}
</style>
