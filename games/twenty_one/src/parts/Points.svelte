<script lang="ts">
	// Everyone's points under a hand, as the production client's, on a card: "Points", then everyone
	// at the table ranked in a compact list, a short row each, with their place, face, name, what the
	// hand gave those it scored for once every hand turned, and their total, two to a row on a phone
	// and one on a computer. While the hand is played and until every hand turned, everyone stands
	// where they were before it; then the same rows slide to their new places while their points
	// count up to the server's totals. Equal totals go by more hands won, as the game's end ranks
	// them. Every number is the server's.
	import { Face, pointsOf, RankedList } from '@partydita/game-kit';
	import type { TwentyOneGame } from '@partydita/protocol';
	import type { Play } from '../play';
	import { pointsListOf } from '../points';
	import { seatResultOf } from '../result';

	let {
		play,
		game,
		turned,
	}: {
		play: Play;
		/** The hand, as it's played or as it settles. */
		game: Exclude<TwentyOneGame, { readonly phase: 'game_over' }>;
		/** Every hand of the result turned face up, on the server's clock. */
		turned: boolean;
	} = $props();

	/** A row's height, in CSS pixels. */
	const ROW = 30;

	const list = $derived(pointsListOf(game, turned));
	// What the hand gave, once every hand turned: nothing of it shows before.
	const ended = $derived(turned && game.phase === 'result' ? game.view : null);
</script>

<div class="points">
	<p class="title">{play.kit('kit.scores')}</p>
	<RankedList
		ids={list.ids}
		before={list.before}
		after={list.after}
		rowHeight={ROW}
		change={ended !== null}
	>
		{#snippet row(id, points, place)}
			{@const gained = ended === null ? 0 : (seatResultOf(ended, id)?.points ?? 0)}
			<span class={{ row: true, you: id === play.you }}>
				<span class="place">{place}</span>
				<Face seat={play.seatOf(id)} {id} size={22} />
				<span class="name">{play.labelOf(id, { away: false })}</span>
				{#if gained > 0}
					<span class="gained">{play.kit('kit.gained', { points: gained })}</span>
				{/if}
				<span class="total" aria-hidden="true">{points}</span>
				<span class="unseen">{pointsOf(play.kit, points)}</span>
			</span>
		{/snippet}
	</RankedList>
</div>

<style>
	/* On a card, as every ranked list: the points won read there, as they don't on the sky's foot.
	   Two to a row on a phone, one on a computer, whose column is narrow. A little closer over and
	   under than a card's, as its rows have room of their own. */
	.points {
		--ranked-columns: 2;
		padding: 10px var(--ui-space-4);
		border-radius: var(--ui-radius-card);
		background: var(--ui-surface);
	}

	:global(html[data-layout='computer']) .points {
		--ranked-columns: 1;
	}

	.title {
		margin: 0;
		font: var(--ui-text-subheading);
	}

	.row {
		display: flex;
		align-items: center;
		gap: 6px;
		min-width: 0;
	}

	.place {
		flex: none;
		min-width: 1ch;
		color: var(--ui-muted);
		font: var(--ui-text-small);
		font-weight: 700;
	}

	.name {
		flex: 1;
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.you .name {
		font-weight: 700;
	}

	.gained {
		flex: none;
		color: var(--ui-success);
		font-weight: 700;
	}

	.total {
		flex: none;
		min-width: 1.2ch;
		font-weight: 700;
		text-align: right;
	}

	/* For screen readers alone: the total in words. */
	.unseen {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip: rect(0 0 0 0);
		white-space: nowrap;
	}
</style>
