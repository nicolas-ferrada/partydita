<script lang="ts">
	// A player's avatar in a game, faint while they're away, as the production client draws it. One
	// with no seat, who left or the audience's seat, keeps the room an avatar takes, so that a list
	// stays lined up.
	import { Avatar } from '@partydita/ui';
	import type { GameSeat } from './context';

	let {
		seat,
		size = 30,
	}: {
		/** Their seat, or undefined for one who left or the audience's seat. */
		seat: GameSeat | undefined;
		/** In CSS pixels. */
		size?: number;
	} = $props();
</script>

<span
	class={{ face: true, away: seat?.away === true }}
	style:width="{size}px"
	style:height="{size}px"
>
	{#if seat}
		<Avatar id={seat.id} nickname={seat.name} avatar={seat.avatar} {size} />
	{/if}
</span>

<style>
	.face {
		display: inline-flex;
		flex: none;
	}

	.away {
		opacity: 0.4;
	}
</style>
