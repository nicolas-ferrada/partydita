<script lang="ts">
	// The standings, as the production client's: the round just played, by its number and its game,
	// and the match points each place gets, as the API documents them; then everyone in the match, and
	// the audience's seat once it scored, ranked by their match points, sliding from where they stood
	// before the round to where they stand now while the points count up. Each row has its place in
	// the round, blank where it placed them nowhere, and what the round gave them, beating in, or that
	// it gave them nothing. The place is the round's; the order is the match's. Every number is the
	// view's.
	import {
		Face,
		Pop,
		RankedList,
		rankedOf,
		totalsBefore,
		type GameSeat,
		type GameTranslate,
		type KitTranslate,
		type PointsFormat,
	} from '@partydita/game-kit';
	import { SHUFFLE_PLACE_POINTS, type ShufflePhaseViews } from '@partydita/protocol';
	import { lastRoundOf, placeIn, wonIn } from '../standings';
	import type { en } from '../texts/en';

	/** Each of the ranking's rows, in CSS pixels: the production client's. */
	const ROW_HEIGHT = 44;

	let {
		t,
		kit,
		view,
		game,
		seatOf,
		labelOf,
		points,
	}: {
		t: GameTranslate<typeof en>;
		kit: KitTranslate;
		view: ShufflePhaseViews['standings'];
		/** The round just played's game, by the name the app gives it. */
		game: string;
		seatOf: (id: string) => GameSeat | undefined;
		/** Who `id` is, as the ranking names them, as with "(you)". */
		labelOf: (id: string) => string;
		points: PointsFormat;
	} = $props();

	const last = $derived(lastRoundOf(view));
	const ids = $derived(rankedOf(view, { audience: 'scores' }));
	const before = $derived(totalsBefore(ids, view, last));
</script>

<div class="standings">
	<h3 class="title">{t('roundResult', { n: view.stage, game })}</h3>
	<p class="by-place">{t('byPlace', { points: SHUFFLE_PLACE_POINTS.join(' · ') })}</p>
	<div class="ranked">
		<RankedList {ids} {before} after={view.scores} rowHeight={ROW_HEIGHT}>
			{#snippet row(id, total)}
				{@const place = placeIn(last, id)}
				{@const won = wonIn(last, id)}
				<span class="row">
					<span class="place">{place === null ? '' : t('place', { n: place })}</span>
					<Face seat={seatOf(id)} {id} size={28} />
					<span class="name">{labelOf(id)}</span>
					{#if won > 0}
						<span class="won">
							<Pop trigger={view.stage} to={1.3} inline>
								{kit('kit.gained', { points: won })}
							</Pop>
						</span>
					{:else}
						<span class="none">{t('noPoints')}</span>
					{/if}
					<span class="total">{points(total)}</span>
				</span>
			{/snippet}
		</RankedList>
	</div>
</div>

<style>
	.standings {
		display: flex;
		flex-direction: column;
		padding-top: 4px;
	}

	.title {
		margin: 0;
		font-size: 22px;
		font-weight: 900;
		line-height: 1.3;
		text-align: center;
		overflow-wrap: anywhere;
	}

	.by-place {
		margin: 0;
		color: rgb(255 255 255 / 70%);
		font-size: 12px;
		line-height: 1.33;
		text-align: center;
	}

	.ranked {
		margin-top: 12px;
	}

	.row {
		display: flex;
		align-items: center;
		min-width: 0;
	}

	/* The round's place, in a column of its own, so that the faces line up. */
	.place {
		flex: none;
		width: 36px;
		font-weight: 800;
		white-space: nowrap;
	}

	.name {
		flex: 1;
		min-width: 0;
		margin-left: 10px;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.won,
	.none {
		flex: none;
		margin-right: 10px;
	}

	.won {
		color: var(--kit-yellow);
		font-size: 16px;
		font-weight: 900;
	}

	.none {
		color: rgb(255 255 255 / 70%);
		font-size: 12px;
	}

	.total {
		flex: none;
		font-weight: 800;
		white-space: nowrap;
	}
</style>
