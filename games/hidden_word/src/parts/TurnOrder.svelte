<script lang="ts">
	// Who plays when, under the header during the turns, as the production client's turn order: the
	// word's seats in turn order, each an avatar and a name, the player's own named "you", or for
	// someone in the audience, whose seat is all of it, "The audience (you)", whoever's turn it is
	// bigger, ringed in the pink that marks whose turn it is and beating as the turn reaches them,
	// their name brighter than the rest, and a mark under who comes next,
	// as the view says. The fewer at the word, the bigger the avatars and their names, on a phone
	// and a computer alike. Where they don't all fit, the seats narrow with no arrows between them,
	// their avatars and names smaller, and where even that doesn't fit, the row scrolls sideways to
	// keep the turn's seat in its middle. It takes no press, but while it scrolls it takes the focus
	// itself, so that the keyboard and a gamepad reach it and scroll it as touch and a mouse do.
	import { Face, Icon, lessMotion, Pop, reachWhileScrolling } from '@partydita/game-kit';
	import { AUDIENCE_SEAT } from '@partydita/protocol';
	import { ICONS } from '../icons';
	import type { Play } from '../play';
	import { centerOn, seatLayout, type TurnOrder } from '../turnOrder';

	let { order, play }: { order: TurnOrder; play: Play } = $props();

	/** A seat's name: the player's own as "you", or as the audience's seat, whose name it keeps. */
	const nameOf = (id: string): string => {
		if (id !== play.you) return play.nameOf(id);
		return id === AUDIENCE_SEAT ? play.labelOf(id, { away: false }) : play.t('you');
	};

	/** The row's width, once it's laid out. */
	let width = $state<number>();
	const layout = $derived(seatLayout(order.seats.length, width));

	/** How big the turn's avatar grows as it beats. */
	const BEAT = 1.2;
	/** The ring's padding and edge, both sides, as its styles draw them. */
	const RING = 9;
	/** Room over the row for the half of the beat that grows upward, so that nothing of it is cut. */
	const room = $derived(Math.round(((layout.turnFace + RING) * (BEAT - 1)) / 2));

	// The turn's seat in the row's middle where it scrolls: smoothly as the turn moves on, and at once
	// as it first shows or the row is resized, as a phone turned. A row that fits never moves.
	let placed: { readonly current: string; readonly count: number; readonly width: number } | null =
		null;
	const follow = (row: HTMLElement): void => {
		const now = { current: order.current, count: order.seats.length, width };
		if (now.width === undefined) return;
		const same = placed?.current === now.current && placed.count === now.count;
		const resized = placed !== null && placed.width !== now.width;
		// Another snapshot of the same turn leaves the row where the player may have scrolled it.
		if (same && !resized) return;
		const moved = placed !== null && !resized;
		placed = { ...now, width: now.width };
		const index = order.seats.indexOf(now.current);
		const max = row.scrollWidth - row.clientWidth;
		if (index < 0 || max <= 0) return;
		row.scrollTo({
			left: centerOn(index, layout, row.clientWidth, max),
			behavior: moved && !lessMotion() ? 'smooth' : 'auto',
		});
	};
</script>

{#snippet face(id: string, current: boolean)}
	<span class={{ ring: true, current }}>
		<Face seat={play.seatOf(id)} {id} size={current ? layout.turnFace : layout.face} />
	</span>
{/snippet}

<div
	class="order"
	style:padding-top="{room}px"
	bind:clientWidth={width}
	{@attach follow}
	{@attach reachWhileScrolling}
>
	<ol class="seats" style:gap="{layout.gap}px" style:--name="{layout.name}px">
		{#each order.seats as id, i (id)}
			{@const current = id === order.current}
			<li aria-current={current || undefined}>
				{#if i > 0 && !layout.narrow}
					<span class="arrow" aria-hidden="true"><Icon icon={ICONS.chevronRight} size={16} /></span>
				{/if}
				<span class="seat" style:width="{layout.seat}px">
					{#if current}
						<Pop trigger="turn:{id}" to={BEAT}>{@render face(id, true)}</Pop>
					{:else}
						{@render face(id, false)}
					{/if}
					<span class={{ name: true, current }}>{nameOf(id)}</span>
					<span class={{ next: true, shown: id === order.next }} aria-hidden="true">
						<Icon icon={ICONS.dropUp} size={16} />
					</span>
				</span>
			</li>
		{/each}
	</ol>
</div>

<style>
	/* 2 px under the header, and inside the row, the room the turn's seat takes to beat with nothing
	   cut: 6 px in all at a full table, as the production client's. Its scrollbar doesn't show: it
	   follows the turn by itself. */
	.order {
		margin-top: 2px;
		overflow-x: auto;
		overflow-y: hidden;
		scrollbar-width: none;
	}

	.order::-webkit-scrollbar {
		display: none;
	}

	/* Where it takes the focus itself, as it scrolls: ringed inside its edges, as a frame's phase that
	   scrolls is, and only for the keyboard and a gamepad (ui's Button.svelte says how). */
	.order:focus {
		outline: var(--ui-size-ring) solid var(--ui-ring);
		outline-offset: calc(-1 * var(--ui-size-ring));
	}

	:global(html:not([data-gamepad])) .order:focus:not(:focus-visible) {
		outline: none;
	}

	/* Each seat in the row's middle, as the production client's: the turn's, taller, sets it. */
	.seats {
		display: flex;
		align-items: center;
		width: max-content;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	li {
		display: flex;
		align-items: center;
	}

	.arrow {
		display: flex;
		color: var(--ui-border);
	}

	.seat {
		display: flex;
		flex-direction: column;
		align-items: center;
		min-width: 0;
	}

	/* Every avatar in a ring: the turn's in pink, the rest's unseen, so that they line up. */
	.ring {
		display: flex;
		padding: 2px;
		border: 2.5px solid transparent;
		border-radius: 50%;
	}

	.ring.current {
		border-color: var(--ui-tip);
	}

	/* The names in the theme's quieter words, the turn's in its words, which both read on the sky, as
	   big as the seats make them. */
	.name {
		box-sizing: border-box;
		max-width: 100%;
		margin-top: 2px;
		overflow: hidden;
		color: var(--ui-muted);
		font: var(--ui-text-chip);
		font-size: var(--name);
		line-height: 1.2;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.name.current {
		color: var(--ui-text);
	}

	.next {
		display: flex;
		color: transparent;
	}

	.next.shown {
		color: var(--ui-muted);
	}
</style>
