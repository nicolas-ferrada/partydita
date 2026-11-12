<script lang="ts">
	// The round's result, as the production client's: its clearest clues and the but the table missed
	// most, each popping in with its author and what it was; then everyone at the table ranked by
	// their points, on a card, sliding from where they stood before the round to where they stand now
	// while the points count up, with what the round gave each where it gave something, the
	// audience's seat with its crowd. Everyone who plays says they're ready for the next round, but someone in the
	// audience, whose seat the result never waits for; the server moves on once all those here are, or
	// when the phase ends. A round with no valid buts has no highlights. Every number is the view's. While the
	// round's moment plays over the screen, the ranking keeps its place empty, and it and the
	// highlights' pops come as it gives the screen back.
	import {
		GameButton,
		rankedOf,
		RankedList,
		readyOf,
		ScoreRow,
		totalsBefore,
	} from '@partydita/game-kit';
	import { rateSetReady, type RatePhaseViews } from '@partydita/protocol';
	import { ICONS } from '../icons';
	import Highlight from '../parts/Highlight.svelte';
	import type { Play } from '../play';
	import { highlightsOf } from '../result';
	import type { Screen } from '../screen';

	/** Each of the ranking's rows, in CSS pixels: the design boards'. */
	const ROW_HEIGHT = 48;

	let {
		view,
		screen,
		play,
		board = true,
		sending,
	}: {
		view: RatePhaseViews['round_result'];
		screen: Screen;
		play: Play;
		/** Whether the ranking shows: not while the round's moment plays over the screen. */
		board?: boolean;
		/** Ready is on its way. */
		sending: boolean;
	} = $props();

	const result = $derived(view.result);
	const highlights = $derived(highlightsOf(view, result));
	const ids = $derived(rankedOf(view));
	const before = $derived(totalsBefore(ids, view, result));
	// The game's bots say they're ready too.
	const count = $derived(readyOf(view, play.seatOf, { bots: true }));
	const ready = $derived(view.ready.includes(screen.you));
</script>

<div class="phase">
	{#if highlights.length > 0}
		<ul class="highlights">
			{#each highlights as { kind, but } (`${kind}:${but.id}`)}
				{@const quote = play.t('result.quote', { text: but.text, name: play.nameOf(but.by) })}
				<li>
					{#if kind === 'clear'}
						<Highlight
							icon={ICONS.visibility}
							title={play.t('result.clear')}
							line={quote}
							detail={play.t('result.clearDetail', { target: but.target, points: but.writer })}
							trigger="{view.round}:{kind}:{but.id}:{board}"
						/>
					{:else}
						<Highlight
							icon={ICONS.helpCenter}
							title={play.t('result.missed')}
							line={quote}
							detail={but.average === null
								? null
								: play.t('result.missedDetail', { target: but.target, average: but.average })}
							trigger="{view.round}:{kind}:{but.id}:{board}"
						/>
					{/if}
				</li>
			{/each}
		</ul>
	{/if}
	<!-- Its place kept while it waits, so that Ready doesn't move under the player's finger. -->
	<div
		class={{ board: true, shown: board }}
		style:min-height="{ids.length * ROW_HEIGHT}px"
		style:--row="{ROW_HEIGHT}px"
	>
		{#if board}
			<RankedList {ids} {before} after={view.scores} rowHeight={ROW_HEIGHT}>
				{#snippet row(id, points)}
					{@const gained = result.points[id] ?? 0}
					<ScoreRow
						seat={play.seatOf(id)}
						{id}
						name={play.labelOf(id, { away: false })}
						gained={gained > 0 ? play.kit('kit.gained', { points: gained }) : ''}
						points={play.points(points)}
					/>
				{/snippet}
			</RankedList>
		{/if}
	</div>
	{#if !screen.watching && !screen.inAudience}
		<div class="ready">
			<GameButton
				disabled={ready || !screen.live || sending}
				onclick={() => play.send('ready', rateSetReady(view.round))}
			>
				{play.t('result.ready', count)}
			</GameButton>
		</div>
	{/if}
</div>

<style>
	.phase {
		display: flex;
		flex-direction: column;
	}

	.highlights {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-2);
		margin: 0 0 var(--ui-space-2);
		padding: 0;
		list-style: none;
	}

	/* The ranking on a group's card, where every word, points won in success included, reads at 4.5:1
	   whatever the sky behind; a line between rows, drawn on the card rather than on the rows, which
	   slide over it, and none under the last. */
	.board.shown {
		padding: 0 var(--ui-space-4);
		border-radius: var(--ui-radius-group);
		background-color: var(--ui-surface);
		background-image: repeating-linear-gradient(
			to bottom,
			transparent 0 calc(var(--row) - var(--ui-size-divider)),
			var(--ui-raised) calc(var(--row) - var(--ui-size-divider)) var(--row)
		);
		background-repeat: no-repeat;
		background-size: 100% calc(100% - var(--ui-size-divider));
	}

	.ready {
		margin-top: var(--ui-space-4);
	}
</style>
