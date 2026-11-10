<script lang="ts">
	// A word's result, as the production client's: how it ended, beating in as it comes, the word's
	// category over the whole word, every letter beating at once, and where the balloon popped, its
	// burst, smaller on a short place, as the turn draws it there. Then everyone at the table ranked
	// by their points, sliding from where they stood before the word to where they stand now while
	// the points count up, with what the word gave each, once the word's moment gives the screen back.
	// Everyone who plays says they're ready for the next word, never the audience, which the room
	// doesn't wait for; the server moves on once all those here are, or when the phase ends.
	import {
		GameButton,
		Pop,
		RankedList,
		readyOf,
		ScoreRow,
		totalsBefore,
	} from '@partydita/game-kit';
	import { hiddenWordSetReady, type HiddenWordPhaseViews } from '@partydita/protocol';
	import Balloon from '../parts/Balloon.svelte';
	import Board from '../parts/Board.svelte';
	import Category from '../parts/Category.svelte';
	import type { Play } from '../play';
	import type { Screen } from '../screen';

	let {
		view,
		screen,
		play,
		sending,
		short,
		ranking = true,
	}: {
		view: HiddenWordPhaseViews['word_result'];
		screen: Screen;
		play: Play;
		/** "Ready" is on its way. */
		sending: boolean;
		/** The place is short: the burst is smaller. */
		short: boolean;
		/** Whether the ranking shows: not while the word's moment plays over the screen. */
		ranking?: boolean;
	} = $props();

	const result = $derived(view.result);
	const headline = $derived(
		result.outcome === 'popped'
			? play.t('result.popped')
			: play.t(result.outcome === 'guessed' ? 'result.guessed' : 'result.completed', {
					name: play.nameOf(result.by ?? ''),
				}),
	);
	const before = $derived(totalsBefore(view.players, view, result));
	// The game's bots say they're ready too, once every person has.
	const count = $derived(readyOf(view, play.seatOf, { bots: true }));
	const ready = $derived(view.ready.includes(screen.you));
</script>

<div class="phase">
	<Pop trigger={view.round} to={1.2}>
		<p class="headline" role="status">{headline}</p>
	</Pop>
	<div class="category">
		<Category category={view.category} />
	</div>
	<div class="board">
		<Board board={view.board} round={view.round} />
	</div>
	{#if result.outcome === 'popped'}
		<div class="balloon">
			<Balloon misses={view.misses} max={view.maxMisses} popped scale={short ? 0.6 : 1} />
		</div>
	{/if}
	{#if ranking}
		<div class="ranked">
			<RankedList ids={view.players} {before} after={view.scores} rowHeight={34}>
				{#snippet row(id, points)}
					{@const gained = result.points[id] ?? 0}
					<!-- One who's away shows by their faint face alone, as in the production client's list. -->
					<ScoreRow
						seat={play.seatOf(id)}
						{id}
						name={play.labelOf(id, { away: false })}
						gained={gained > 0 ? play.kit('kit.gained', { points: gained }) : ''}
						points={play.t('points', { count: points })}
					/>
				{/snippet}
			</RankedList>
		</div>
	{/if}
	{#if !screen.watching && !screen.inAudience}
		<div class="ready">
			<GameButton
				disabled={ready || !screen.live || sending}
				onclick={() => play.send('ready', hiddenWordSetReady(view.round))}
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

	.headline {
		margin: 0;
		font-size: 24px;
		font-weight: 900;
		line-height: 1.33;
		text-align: center;
	}

	.category,
	.board {
		margin-top: 12px;
	}

	.balloon {
		display: flex;
		justify-content: center;
		margin-top: 10px;
	}

	.ranked {
		margin-top: 14px;
	}

	.ready {
		margin-top: 12px;
	}
</style>
