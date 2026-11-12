<script lang="ts">
	// A player's points in a list, as the production client's: their place where the list has them,
	// their avatar, the audience's seat's crowd included, their name with what they did this round
	// under it, quieter, what they gained, in the one look of points won, and their total.
	import type { GameSeat } from './context';
	import Face from './Face.svelte';

	let {
		place,
		seat,
		id,
		name,
		detail = '',
		gained = '',
		points,
	}: {
		/** Their place, where the list shows places: the first three brighter. */
		place?: number;
		seat: GameSeat | undefined;
		/** Who it is, by id, so that the audience's seat, which has no seat, draws its crowd. */
		id?: string;
		name: string;
		detail?: string;
		/** What they gained this round, written, or nothing. */
		gained?: string;
		/** Their total, written. */
		points: string;
	} = $props();
</script>

<span class="row">
	{#if place !== undefined}
		<span class={{ place: true, top: place <= 3 }}>{place}.</span>
	{/if}
	<Face {seat} {id} size={26} />
	<span class="who">
		<span class="name">{name}</span>
		{#if detail !== ''}
			<span class="detail">{detail}</span>
		{/if}
	</span>
	{#if gained !== ''}
		<span class="gained">{gained}</span>
	{/if}
	<span class="points">{points}</span>
</span>

<style>
	.row {
		display: flex;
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
