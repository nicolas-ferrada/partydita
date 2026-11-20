<script lang="ts">
	// The round's result, as the production client's: who called STOP!, or that time ran out, and the
	// STOP! penalty where the server gave one; the answers nobody else gave right, each popping in
	// with its points, on the tip's pink; then everyone ranked, on a card, sliding from how they stood
	// before the round to how they stand now while the points count up, with what the round gave
	// each, a "+0" included. Under them, the player's own round, folded. Every number is the view's.
	// Ready is at the frame's foot (`ReadyBar`). One who watches has no round of their own. Someone in
	// the audience reads its seat's round, where the seat played it. While the round's moment plays
	// over the screen, the ranking keeps its place empty, and it and the answers' beats come as it
	// gives the screen back. On a computer, the table's row goes over it all, with who's ready, and
	// the round's letter stands big at the left.
	import {
		Fold,
		Icon,
		ICONS,
		Panel,
		Pop,
		rankedOf,
		RankedList,
		ScoreRow,
		totalsBefore,
	} from '@partydita/game-kit';
	import type { TuttiFruttiPhaseViews } from '@partydita/protocol';
	import type { Snippet } from 'svelte';
	import { closedText } from '../moment';
	import BesideLetter from '../parts/BesideLetter.svelte';
	import YourRound from '../parts/YourRound.svelte';
	import type { Play } from '../play';
	import { RANKING } from '../ranked';
	import { gainedOf, highlightsOf, yourRoundOf } from '../result';
	import type { Screen } from '../screen';

	/** Each of the ranking's rows, in CSS pixels, as the design's rows on a card. */
	const ROW_HEIGHT = 48;

	let {
		view,
		screen,
		play,
		board = true,
		table,
	}: {
		view: TuttiFruttiPhaseViews['round_result'];
		screen: Screen;
		play: Play;
		/** Whether the ranking shows: not while the round's moment plays over the screen. */
		board?: boolean;
		/** The table's row, with who's ready. */
		table?: Snippet | undefined;
	} = $props();

	const result = $derived(view.result);
	const closed = $derived(closedText(play.t, play.nameOf, result));
	const highlights = $derived(highlightsOf(view, result));
	const ids = $derived(rankedOf(view, RANKING));
	const before = $derived(totalsBefore(ids, view, result));
	const answers = $derived(yourRoundOf(view.review, result, screen.you));
</script>

{@render table?.()}
<BesideLetter letter={view.letter} {play}>
	<div class="phase">
		<p class="closed" role="status">{closed}</p>
		{#if result.bastaPenalty !== null}
			<Panel>
				<p class="penalty">
					{play.t('result.penalty', { name: play.nameOf(result.bastaPenalty) })}
				</p>
			</Panel>
		{/if}
		{#if highlights.length > 0}
			<ul class="highlights">
				{#each highlights as { playerId, category, text, points }, i (i)}
					<li>
						<Pop trigger="{view.round}:{i}:{board}" within>
							<span class="highlight">
								<Icon icon={ICONS.star} size={18} />
								<span class="line">
									{play.t('result.highlight', { name: play.nameOf(playerId), category, text })}
								</span>
								<span class="worth">{play.kit('kit.gained', { points })}</span>
							</span>
						</Pop>
					</li>
				{/each}
			</ul>
		{/if}
		<!-- Its place kept while it waits, so that nothing under it moves as it comes. -->
		<div class="ranked" style:min-height="{ids.length * ROW_HEIGHT}px">
			{#if board}
				<RankedList {ids} {before} after={view.scores} rowHeight={ROW_HEIGHT}>
					{#snippet row(id, points)}
						{@const gained = gainedOf(result, id)}
						<ScoreRow
							seat={play.seatOf(id)}
							{id}
							name={play.labelOf(id)}
							gained={gained === null ? '' : play.kit('kit.gained', { points: gained })}
							points={play.points(points)}
						/>
					{/snippet}
				</RankedList>
			{/if}
		</div>
		{#if !screen.watching}
			<div class="group">
				<Fold title={play.t(screen.inAudience ? 'audience.round' : 'result.yours')}>
					<YourRound {answers} {play} />
				</Fold>
			</div>
		{/if}
	</div>
</BesideLetter>

<style>
	/* The production client's column, centered in a wider one. */
	.phase {
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-3);
		width: 100%;
		max-width: var(--kit-piece);
		margin-inline: auto;
	}

	p {
		margin: 0;
	}

	.closed {
		font: var(--ui-text-heading);
		text-align: center;
	}

	.penalty {
		font: var(--ui-text-label);
		text-align: center;
	}

	.highlights {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-2);
		margin: 0;
		padding: 0;
		list-style: none;
	}

	/* On the tip's pink, in ink, as a tip is. */
	.highlight {
		display: flex;
		align-items: center;
		gap: var(--ui-space-2);
		padding: var(--ui-space-2) var(--ui-space-3);
		border-radius: var(--ui-radius-tip);
		background: var(--ui-tip);
		color: var(--ui-ink);
		font: var(--ui-text-label);
	}

	/* Two lines at most, as the production client's. */
	.line {
		display: -webkit-box;
		flex: 1;
		min-width: 0;
		overflow: hidden;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 2;
		line-clamp: 2;
	}

	.worth {
		flex: none;
	}

	/* On a card, where the points won read in success. */
	.ranked {
		padding: 0 var(--ui-space-4);
		border-radius: var(--ui-radius-group);
		background: var(--ui-surface);
	}

	.group {
		padding: 0 var(--ui-space-4);
		border-radius: var(--ui-radius-group);
		background: var(--ui-surface);
	}
</style>
