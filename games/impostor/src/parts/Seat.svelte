<script lang="ts">
	// A player as the game shows them: their avatar and their name, marked when it's the player, and
	// dimmed while they're away. One who left, or the audience's seat, shows by name alone.
	import { Avatar } from '@partydita/game-kit';
	import type { Play } from '../play';

	let {
		id,
		play,
		size = 28,
	}: {
		id: string;
		play: Play;
		/** The avatar's width and height, in CSS pixels. */
		size?: number;
	} = $props();

	const seat = $derived(play.seatOf(id));
	const name = $derived(play.nameOf(id));
</script>

<span class={{ seat: true, away: seat?.away === true }}>
	{#if seat}
		<Avatar {id} nickname={seat.name} avatar={seat.avatar} {size} />
	{/if}
	<span class="name">{id === play.you ? play.t('name.you', { name }) : name}</span>
	{#if seat?.away}
		<span class="tag">{play.t('tag.away')}</span>
	{/if}
</span>

<style>
	.seat {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		min-width: 0;
	}

	.name {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.away :global(.avatar) {
		filter: grayscale(1);
		opacity: 0.5;
	}

	.tag {
		font-size: 0.8125rem;
		opacity: 0.7;
	}
</style>
