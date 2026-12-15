<script lang="ts">
	// The standings, as the production client's: the round just played, by its number and its game,
	// and the match points each place gets, as the API documents them; then everyone in the match, and
	// the audience's seat once it scored, ranked by their match points, sliding from where they stood
	// before the round to where they stand now while the points count up. Each row has its place in
	// the round, blank where it placed them nowhere, and what the round gave them, beating in, or that
	// it gave them nothing. The place is the round's; the order is the match's. Every number is the
	// view's. For one who watched the round following someone, how that one did in it, by their face,
	// under the title.
	import {
		Face,
		Pop,
		RankedList,
		rankedOf,
		SIZES,
		totalsBefore,
		type GameSeat,
		type GameTranslate,
		type KitTranslate,
		type PointsFormat,
	} from '@partydita/game-kit';
	import { SHUFFLE_PLACE_POINTS, type ShufflePhaseViews } from '@partydita/protocol';
	import { lastRoundOf, placeIn, wonIn } from '../standings';
	import type { en } from '../texts/en';

	let {
		t,
		kit,
		view,
		game,
		seatOf,
		labelOf,
		points,
		follow = null,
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
		/** Whom the player followed in the round, by id, and the line of how they did; or none. */
		follow?: { readonly id: string; readonly line: string } | null;
	} = $props();

	const last = $derived(lastRoundOf(view));
	const ids = $derived(rankedOf(view, { audience: 'scores' }));
	const before = $derived(totalsBefore(ids, view, last));
</script>

<div class="standings">
	<h3 class="title">{t('roundResult', { n: view.stage, game })}</h3>
	{#if follow !== null}
		<p class="followed">
			<Face seat={seatOf(follow.id)} id={follow.id} size={28} />
			<span>{follow.line}</span>
		</p>
	{/if}
	<div class="ranked" style:--row="{SIZES.row}px">
		<RankedList {ids} {before} after={view.scores} rowHeight={SIZES.row}>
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
	<p class="by-place">{t('byPlace', { points: SHUFFLE_PLACE_POINTS.join(' · ') })}</p>
</div>

<style>
	.standings {
		display: flex;
		flex-direction: column;
		padding-top: var(--ui-space-1);
	}

	.title {
		margin: 0;
		font: var(--ui-text-heading);
		text-align: center;
		overflow-wrap: anywhere;
	}

	/* How the one followed did: their face and the line, centered under the title, in the primary. */
	.followed {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: var(--ui-space-2);
		margin: var(--ui-space-2) 0 0;
		color: var(--ui-primary);
		font: var(--ui-text-label);
		text-align: center;
	}

	.by-place {
		margin: var(--ui-space-3) 0 0;
		color: var(--ui-muted);
		font: var(--ui-text-small);
		text-align: center;
	}

	/* On a group's card, a line between each two rows, where the rows stand whichever slides where:
	   one under each row but the last. */
	.ranked {
		margin-top: var(--ui-space-3);
		padding: 0 var(--ui-space-3);
		border-radius: var(--ui-radius-group);
		background: var(--ui-surface)
			repeating-linear-gradient(
				transparent 0 calc(var(--row) - var(--ui-size-divider)),
				var(--ui-raised) calc(var(--row) - var(--ui-size-divider)) var(--row)
			)
			0 0 / 100% calc(100% - var(--row)) no-repeat;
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

	/* Points won, in their one look. */
	.won {
		color: var(--ui-success);
		font-size: 16px;
		font-weight: 700;
	}

	.none {
		color: var(--ui-muted);
		font: var(--ui-text-small);
	}

	.total {
		flex: none;
		font-weight: 700;
		white-space: nowrap;
	}
</style>
