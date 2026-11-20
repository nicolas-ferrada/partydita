<script lang="ts">
	// A player's points in a list, as the production client's: their place where the list has them,
	// their avatar, the audience's seat's crowd included, their name with what they did this round
	// under it, quieter, what the list adds before their points, what they gained, in the one look of
	// points won, and their total.
	import type { Snippet } from 'svelte';
	import type { GameSeat } from './context';
	import Face from './Face.svelte';

	let {
		place,
		seat,
		id,
		left,
		name,
		detail = '',
		gained = '',
		points,
		children,
	}: {
		/** Their place, where the list shows places: the first three brighter. */
		place?: number;
		seat: GameSeat | undefined;
		/** Who it is, by id, so that the audience's seat, which has no seat, draws its crowd. */
		id?: string;
		/** Who it is where they have no seat, as one who left whom the list still names. */
		left?: { readonly id: string; readonly name: string };
		name: string;
		detail?: string;
		/** What they gained this round, written, or nothing. */
		gained?: string;
		/** Their total, written. */
		points: string;
		/**
		 * What the list adds before their points, as the awards they took: a piece of it as wide as
		 * the row, as what those unfold, goes under the row (`order: 1`, `flex-basis: 100%`).
		 */
		children?: Snippet;
	} = $props();
</script>

<div class="row">
	{#if place !== undefined}
		<span class={{ place: true, top: place <= 3 }}>{place}.</span>
	{/if}
	<Face {seat} {id} {left} size={26} />
	<div class="who">
		<span class="name">{name}</span>
		{#if detail !== ''}
			<span class="detail">{detail}</span>
		{/if}
	</div>
	{@render children?.()}
	{#if gained !== ''}
		<span class="gained">{gained}</span>
	{/if}
	<span class="points">{points}</span>
</div>

<style>
	/* It wraps only where what it holds asks, as a piece as wide as the row: the name shrinks
	   first. */
	.row {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		min-width: 0;
		padding: 3px 0;
	}

	.place {
		flex: none;
		width: 30px;
		color: var(--ui-muted);
		font-weight: 700;
	}

	.place.top {
		color: var(--ui-text);
	}

	.who {
		display: flex;
		flex: 1;
		flex-direction: column;
		justify-content: center;
		min-width: 0;
		margin-left: 10px;
	}

	.name,
	.detail {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.detail {
		color: var(--ui-muted);
		font-size: 12px;
		line-height: 1.33;
	}

	.gained {
		flex: none;
		margin-right: 10px;
		color: var(--ui-success);
		font-weight: 700;
	}

	.points {
		flex: none;
		font-weight: 700;
		white-space: nowrap;
	}
</style>
