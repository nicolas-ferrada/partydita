<script lang="ts">
	// The round's result, as the production client's: who called STOP!, or that time ran out, and the
	// STOP! penalty where the server gave one; the answers nobody else gave right, each popping in
	// with its points; then everyone ranked, sliding from how they stood before the round to how they
	// stand now while the points count up, with what the round gave each, a "+0" included. Under
	// them, the player's own round, folded, and Ready, with how many are. Every number is the view's.
	// One who watches has neither their round nor Ready. Someone in the audience reads its seat's
	// round, where the seat played it, and has no Ready. While the round's moment plays over the
	// screen, the ranking keeps its place empty, and it and the answers' beats come as it gives the
	// screen back.
	import {
		Fold,
		GameButton,
		Icon,
		ICONS,
		Panel,
		Pop,
		rankedOf,
		RankedList,
		readyOf,
		ScoreRow,
		totalsBefore,
	} from '@partydita/game-kit';
	import { tuttiFruttiResultReady, type TuttiFruttiPhaseViews } from '@partydita/protocol';
	import { closedText } from '../moment';
	import YourRound from '../parts/YourRound.svelte';
	import type { Play } from '../play';
	import { RANKING } from '../ranked';
	import { gainedOf, highlightsOf, yourRoundOf } from '../result';
	import type { Screen } from '../screen';

	/** Each of the ranking's rows, in CSS pixels: the production client's, shorter than the Impostor's. */
	const ROW_HEIGHT = 34;

	let {
		view,
		screen,
		play,
		board = true,
		sending,
	}: {
		view: TuttiFruttiPhaseViews['round_result'];
		screen: Screen;
		play: Play;
		/** Whether the ranking shows: not while the round's moment plays over the screen. */
		board?: boolean;
		/** Ready is on its way. */
		sending: boolean;
	} = $props();

	const result = $derived(view.result);
	const closed = $derived(closedText(play.t, play.nameOf, result));
	const highlights = $derived(highlightsOf(view, result));
	const ids = $derived(rankedOf(view, RANKING));
	const before = $derived(totalsBefore(ids, view, result));
	const answers = $derived(yourRoundOf(view.review, result, screen.you));
	// The game's bots never say they're ready, and the room never waits for them.
	const count = $derived(readyOf(view, play.seatOf, { bots: false }));
	const ready = $derived(view.ready.includes(screen.you));
</script>

<div class="phase">
	<p class="closed" role="status">{closed}</p>
	{#if result.bastaPenalty !== null}
		<div class="penalty">
			<Panel>
				<p>{play.t('result.penalty', { name: play.nameOf(result.bastaPenalty) })}</p>
			</Panel>
		</div>
	{/if}
	{#if highlights.length > 0}
		<ul class="highlights">
			{#each highlights as { playerId, category, text, points }, i (i)}
				<li>
					<Pop trigger="{view.round}:{i}:{board}">
						<span class="highlight">
							<span class="star"><Icon icon={ICONS.star} size={18} /></span>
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
	<!-- Its place kept while it waits, so that Ready doesn't move under the player's finger. -->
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
		<Fold title={play.t(screen.inAudience ? 'audience.round' : 'result.yours')}>
			<YourRound {answers} {play} />
		</Fold>
	{/if}
	{#if !screen.watching && !screen.inAudience}
		<div class="ready">
			<GameButton
				disabled={ready || !screen.live || sending}
				onclick={() => play.send('ready', tuttiFruttiResultReady(view.round))}
			>
				{play.t('ready', count)}
			</GameButton>
		</div>
	{/if}
</div>

<style>
	/* The production client's column, centered in a wider one. */
	.phase {
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		width: 100%;
		max-width: var(--kit-piece);
		margin-inline: auto;
	}

	p {
		margin: 0;
	}

	.closed {
		font-size: 20px;
		font-weight: 900;
		line-height: 1.3;
		text-align: center;
	}

	.penalty {
		margin-top: 8px;
		font-weight: 700;
		text-align: center;
	}

	.highlights {
		margin: 8px 0 0;
		padding: 0;
		list-style: none;
	}

	.highlight {
		display: flex;
		align-items: center;
		gap: 6px;
		padding-bottom: 4px;
	}

	.star {
		display: inline-flex;
		flex: none;
		color: var(--kit-yellow);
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
		font-weight: 800;
	}

	.ranked {
		margin-top: 8px;
	}

	.ready {
		margin-top: 12px;
	}
</style>
