<script lang="ts">
	// A rival's hand in a row, in the player's table's well, as the production client draws one: their
	// face, faint while they're away, their name on one line with what their hand reads under it,
	// their cards, overlapping, and what those face up are worth, quieter while any lies face down, and
	// once the hand settled and every card shows, the one total it settled with. Its cards fly in from
	// the deck with the deal where this screen saw the hand dealt. Once every hand turned, what it
	// reads is how the hand ended, bold, in the theme's success where it scored and its danger where it
	// didn't. The same row on every layout: the well lays the rows out.
	import { Face } from '@partydita/game-kit';
	import type { TwentyOneCard } from '@partydita/protocol';
	import type { DealPlace } from '../deal';
	import { rowLabel, rowTotal } from '../labels';
	import type { Play } from '../play';
	import { CARD_WIDTHS } from '../row';
	import CardRow from './CardRow.svelte';

	let {
		play,
		id,
		cards,
		hidden,
		status,
		tone = null,
		settled = false,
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
		/** How it ended, once every hand turned: it scored, or it didn't. */
		tone?: 'scored' | 'missed' | null;
		/** The hand settled: nobody plays it any more. */
		settled?: boolean;
		/** Their seat's place in the deal, where this screen saw the hand dealt, or null. */
		place: DealPlace | null;
		/** The deck their cards fly from. */
		deck: () => Element | null | undefined;
	} = $props();

	const name = $derived(play.nameOf(id));
</script>

<div class="row">
	<span class="face"><Face seat={play.seatOf(id)} left={{ id, name }} size={28} /></span>
	<p class="who">
		<span class="name">{name}</span>
		<span class={['status', tone]}>{status}</span>
	</p>
	<span class="cards">
		<CardRow
			{cards}
			{hidden}
			width={CARD_WIDTHS.others}
			overlap
			label={rowLabel(play.t, cards, hidden, settled)}
			{place}
			{deck}
		/>
	</span>
	<span class={{ total: true, faded: hidden > 0 }}>
		{rowTotal(play.t, cards, hidden, settled)}
	</span>
</div>

<style>
	.row {
		display: flex;
		align-items: center;
		min-width: 0;
		padding: 2px 0;
	}

	.face,
	.cards {
		display: flex;
		flex: none;
	}

	/* Its name and status take what the face, the cards and the total leave, 10 px after the face. */
	.who {
		display: flex;
		flex: 1;
		flex-direction: column;
		min-width: 0;
		margin: 0 var(--ui-space-2) 0 10px;
	}

	.name {
		overflow: hidden;
		font-weight: 700;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.status {
		color: var(--ui-muted);
		font: var(--ui-text-small);
	}

	.scored,
	.missed {
		font-weight: 700;
	}

	.scored {
		color: var(--ui-success);
	}

	.missed {
		color: var(--ui-danger-words);
	}

	/* What the cards face up are worth, at the row's end, as wide as a soft total at least. */
	.total {
		flex: none;
		min-width: 2.5em;
		font-weight: 700;
		text-align: right;
	}

	.faded {
		color: var(--ui-muted);
	}
</style>
