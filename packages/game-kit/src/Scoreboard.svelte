<script lang="ts">
	// The scoreboard any game shows: everyone's totals in order, as the server counts them, with the
	// round's points beside them, equal totals sharing a place, the player marked, the winners the
	// server names marked too, and those who left and the audience's seat keeping their points. It
	// only orders what the server says, and adds nothing up. Its rows rise into place whenever it's
	// drawn, so that whoever draws it says when it shows: as a round's result settles, or as
	// something drawn over the result gives the screen back.
	import { AUDIENCE_SEAT } from '@partydita/protocol';
	import { Avatar } from '@partydita/ui';
	import type { GameSeat } from './context';
	import { standingsOf } from './standings';
	import type { KitTranslate } from './texts';

	let {
		t,
		totals,
		points = {},
		seats,
		you,
		winners = [],
	}: {
		/** game-kit's texts, as the game's context gives them. */
		t: KitTranslate;
		/** Everyone's totals, as the server counts them: those who left and the audience's seat too. */
		totals: Readonly<Record<string, number>>;
		/** The round's points by id, as the server gives them, beside the totals. */
		points?: Readonly<Record<string, number>>;
		/** Who plays, in the room's order: their names and avatars, and the order of equal totals. */
		seats: readonly GameSeat[];
		/** The player's own id. */
		you: string;
		/** The winners, as the server names them. */
		winners?: readonly string[];
	} = $props();

	const id = $props.id();
	const rows = $derived(
		standingsOf(
			totals,
			seats.map((seat) => seat.id),
		),
	);
	const seatOf = $derived(new Map(seats.map((seat) => [seat.id, seat])));

	const nameOf = (who: string): string =>
		seatOf.get(who)?.name ?? t(who === AUDIENCE_SEAT ? 'scoreboard.audience' : 'scoreboard.gone');

	/** What a row says beside the name, in words, so that no mark is told by its look alone. */
	const tagsOf = (who: string): string[] => [
		...(who === you ? [t('scoreboard.you')] : []),
		...(winners.includes(who) ? [t('scoreboard.winner')] : []),
		...(seatOf.get(who)?.away === true ? [t('scoreboard.away')] : []),
	];
</script>

<section class="scoreboard" aria-labelledby="{id}-title">
	<h2 id="{id}-title">{t('scoreboard.title')}</h2>
	<ol>
		{#each rows as row, i (row.id)}
			{@const seat = seatOf.get(row.id)}
			{@const round = points[row.id]}
			{@const tags = tagsOf(row.id)}
			<li
				class={{ you: row.id === you, top: winners.includes(row.id), away: seat?.away === true }}
				style:--i={i}
			>
				<span class="place" aria-hidden="true">{row.place}</span>
				<span class="hidden">
					{t(row.tied ? 'scoreboard.tied' : 'scoreboard.place', { place: row.place })}
				</span>
				<span class="face">
					{#if seat}
						<Avatar id={row.id} nickname={seat.name} avatar={seat.avatar} size={28} />
					{/if}
				</span>
				<span class="who">
					<span class="name">{nameOf(row.id)}</span>
					{#if tags.length > 0}
						<span class="tags">{tags.join(' · ')}</span>
					{/if}
				</span>
				<span class="round">
					{#if round !== undefined}
						<span aria-hidden="true">{t('scoreboard.plus', { points: round })}</span>
						<span class="hidden">{t('scoreboard.round', { points: round })}</span>
					{/if}
				</span>
				<span class="total" aria-hidden="true">{row.total}</span>
				<span class="hidden">{t('scoreboard.total', { points: row.total })}</span>
			</li>
		{/each}
	</ol>
</section>

<style>
	.scoreboard {
		display: flex;
		flex-direction: column;
		gap: 8px;
	}

	h2 {
		margin: 0;
		font-size: 0.875rem;
		font-weight: 600;
		letter-spacing: 0.04em;
		opacity: 0.75;
		text-transform: uppercase;
	}

	/* Twelve rows fit a phone in portrait with little scrolling: short rows, the name taking what's
	   left of the width, and the numbers in columns of their own. */
	ol {
		display: flex;
		flex-direction: column;
		gap: 3px;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	li {
		position: relative;
		box-sizing: border-box;
		display: grid;
		grid-template-columns: 1.5em 28px minmax(0, 1fr) auto 2.5em;
		align-items: center;
		gap: 8px;
		min-height: 40px;
		padding: 3px 12px 3px 8px;
		border-radius: 12px;
		background: rgb(255 255 255 / 7%);
		animation: rise 0.3s ease-out both;
		animation-delay: calc(var(--i, 0) * 40ms);
	}

	li.you {
		background: rgb(255 255 255 / 18%);
	}

	li.top {
		outline: 2px solid #ffd166;
		outline-offset: -2px;
	}

	@keyframes rise {
		from {
			opacity: 0;
			transform: translateY(8px);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		li {
			animation: none;
		}
	}

	.place {
		font-weight: 800;
		text-align: center;
		font-variant-numeric: tabular-nums;
	}

	.face {
		display: flex;
	}

	.away .face {
		filter: grayscale(1);
		opacity: 0.5;
	}

	.who {
		display: flex;
		flex-direction: column;
		min-width: 0;
		line-height: 1.2;
	}

	.name,
	.tags {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.name {
		font-weight: 600;
	}

	.tags {
		font-size: 0.75rem;
		opacity: 0.8;
	}

	.round {
		font-weight: 700;
		color: #06d6a0;
		font-variant-numeric: tabular-nums;
	}

	.total {
		font-size: 1.125rem;
		font-weight: 800;
		text-align: end;
		font-variant-numeric: tabular-nums;
	}

	/* For screen readers only, out of the row's columns. */
	.hidden {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip: rect(0 0 0 0);
		white-space: nowrap;
	}
</style>
