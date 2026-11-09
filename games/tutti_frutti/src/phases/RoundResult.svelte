<script lang="ts">
	// The round's result, as the production client's: who called STOP!, or that time ran out, and the
	// STOP! penalty where the server gave one; the answers nobody else gave right, each popping in
	// with its points; then everyone ranked, sliding from how they stood before the round to how they
	// stand now while the points count up, with what the round gave each, a "+0" included. Under
	// them, the player's own round, folded, and Ready, with how many are. Every number is the view's.
	// One who watches has neither their round nor Ready.
	import {
		Fold,
		GameButton,
		Icon,
		ICONS,
		Panel,
		Pop,
		RankedList,
		ScoreRow,
	} from '@partydita/game-kit';
	import { tuttiFruttiResultReady, type TuttiFruttiPhaseViews } from '@partydita/protocol';
	import YourRound from '../parts/YourRound.svelte';
	import type { Play } from '../play';
	import { rankedOf } from '../ranked';
	import { gainedOf, highlightsOf, readyOf, totalsBefore, yourRoundOf } from '../result';
	import type { Screen } from '../screen';

	let {
		view,
		screen,
		play,
		sending,
	}: {
		view: TuttiFruttiPhaseViews['round_result'];
		screen: Screen;
		play: Play;
		/** Ready is on its way. */
		sending: boolean;
	} = $props();

	const result = $derived(view.result);
	const closed = $derived(
		result.closedBy === 'basta' && result.bastaBy !== null
			? play.t('result.basta', { name: play.nameOf(result.bastaBy) })
			: play.t('result.time'),
	);
	const highlights = $derived(highlightsOf(view, result));
	const ids = $derived(rankedOf(view));
	const before = $derived(totalsBefore(ids, view, result));
	const answers = $derived(yourRoundOf(view.review, result, screen.you));
	const count = $derived(readyOf(view, play.seatOf));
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
					<Pop trigger="{view.round}:{i}">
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
	<div class="ranked">
		<RankedList {ids} {before} after={view.scores} rowHeight={34}>
			{#snippet row(id, points)}
				{@const gained = gainedOf(result, id)}
				<ScoreRow
					seat={play.seatOf(id)}
					name={play.labelOf(id)}
					gained={gained === null ? '' : play.kit('kit.gained', { points: gained })}
					points={play.points(points)}
				/>
			{/snippet}
		</RankedList>
	</div>
	{#if !screen.watching}
		<Fold title={play.t('result.yours')}>
			<YourRound {answers} {play} />
		</Fold>
		<div class="ready">
			<GameButton
				disabled={ready || !screen.live || sending}
				onclick={() => play.send('ready', tuttiFruttiResultReady(view.round))}
			>
				{play.t('result.ready', count)}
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
