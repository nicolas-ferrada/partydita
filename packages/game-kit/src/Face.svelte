<script lang="ts">
	// A player's avatar in a game, faint while they're away, as the production client draws it. One
	// who left, named, draws faint too, by their initial on their color, as the app draws one with no
	// picture, since the room keeps no avatar of theirs, and with no rank's ring, as it keeps no level
	// of theirs either. The audience's seat draws as a crowd, the audience's icon on the palette's sky,
	// never someone's face, and with no ring, as it has no level. One with no seat and no name keeps
	// the room an avatar takes, so that a list stays lined up.
	import { AUDIENCE_SEAT } from '@partydita/protocol';
	import { Avatar } from '@partydita/ui';
	import type { GameSeat } from './context';
	import Icon from './Icon.svelte';
	import { ICONS } from './icons';

	let {
		seat,
		id,
		left,
		size = 30,
	}: {
		/** Their seat, or undefined for one who left or the audience's seat. */
		seat: GameSeat | undefined;
		/** Who they are, by id, where they have no seat, so that the audience's seat draws its crowd. */
		id?: string | undefined;
		/** Who they are where they have no seat, as a view that keeps one who left names them. */
		left?: { readonly id: string; readonly name: string } | undefined;
		/** In CSS pixels. */
		size?: number;
	} = $props();

	const crowd = $derived(seat === undefined && (id ?? left?.id) === AUDIENCE_SEAT);
	const gone = $derived(seat === undefined && !crowd ? left : undefined);
</script>

<span
	class={{ face: true, away: seat?.away === true || gone !== undefined }}
	style:width="{size}px"
	style:height="{size}px"
>
	{#if seat}
		<Avatar id={seat.id} nickname={seat.name} avatar={seat.avatar} {size} />
	{:else if crowd}
		<span class="crowd"><Icon icon={ICONS.groups} size={Math.round(size * 0.6)} /></span>
	{:else if gone}
		<Avatar id={gone.id} nickname={gone.name} avatar={null} {size} framed={false} />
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

	.crowd {
		display: grid;
		flex: 1;
		place-items: center;
		border-radius: 50%;
		background: var(--kit-sky);
		color: var(--kit-ink);
	}
</style>
