<script lang="ts">
	// Someone else's hand in a row, as the production client draws one: their face, faint while
	// they're away, their name on one line with what their hand reads under it, their cards,
	// overlapping, and what those face up are worth, faint while any lies face down. Its cards fly in
	// from the deck with the deal where this screen saw the hand dealt.
	import { Face } from '@partydita/game-kit';
	import type { TwentyOneCard } from '@partydita/protocol';
	import type { DealPlace } from '../deal';
	import { rowLabel, totalText } from '../labels';
	import type { Play } from '../play';
	import { CARD_WIDTHS } from '../row';
	import CardRow from './CardRow.svelte';

	let {
		play,
		id,
		cards,
		hidden,
		status,
		place,
		deck,
	}: {
		play: Play;
		id: string;
		/** Their cards face up, in their order. */
		cards: readonly TwentyOneCard[];
		/** How many lie face down after them. */
		hidden: number;
		/** What their hand reads, under their name. */
		status: string;
		/** Their seat's place in the deal, where this screen saw the hand dealt, or null. */
		place: DealPlace | null;
		/** The deck their cards fly from. */
		deck: () => Element | null | undefined;
	} = $props();

	const name = $derived(play.nameOf(id));
</script>

<div class="row">
	<Face seat={play.seatOf(id)} left={{ id, name }} size={28} />
	<p class="who">
		<span class="name">{name}</span>
		<span class="status">{status}</span>
	</p>
	<CardRow
		{cards}
		{hidden}
		width={CARD_WIDTHS.others}
		overlap
		label={rowLabel(play.t, cards, hidden)}
		{place}
		{deck}
	/>
	<span class={{ total: true, faded: hidden > 0 }}>
		{cards.length === 0 ? '' : totalText(play.t, cards)}
	</span>
</div>

<style>
	.row {
		display: flex;
		align-items: center;
		padding: 4px 0;
	}

	/* Its name and status take what the face, the cards and the total leave, 10 px after the face. */
	.who {
		display: flex;
		flex: 1;
		flex-direction: column;
		min-width: 0;
		margin: 0 0 0 10px;
	}

	.name {
		overflow: hidden;
		font-weight: 700;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.status {
		color: rgb(255 255 255 / 70%);
		font-size: 12px;
	}

	/* What the cards face up are worth, at the row's end in the production client's 52 px. */
	.total {
		flex: none;
		width: 52px;
		font-weight: 800;
		text-align: right;
	}

	.faded {
		color: rgb(255 255 255 / 60%);
	}
</style>
