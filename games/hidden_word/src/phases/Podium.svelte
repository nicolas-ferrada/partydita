<script lang="ts">
	// The game's end, on game-kit's (one game over for every game): its standings, who won as the
	// server names them, or that nobody scored, whether it ended for too few players, the words played
	// and who got each, and the host's way back to the lobby.
	import { CompactChip, GameEnd, ICONS, namesList, standingsIn } from '@partydita/game-kit';
	import { hiddenWordFinish, type HiddenWordPhaseViews } from '@partydita/protocol';
	import type { Play } from '../play';
	import type { Screen } from '../screen';

	let {
		view,
		screen,
		play,
		sending,
	}: {
		view: HiddenWordPhaseViews['game_over'];
		screen: Screen;
		play: Play;
		/** "Back to the lobby" is on its way. */
		sending: boolean;
	} = $props();

	const standings = $derived(standingsIn(view));
	const points = (count: number): string => play.t('points', { count });
	const headline = $derived.by(() => {
		if (view.winners.length === 0) return play.t('over.nobody');
		const names = namesList(
			view.winners.map((id) => play.nameOf(id)),
			play.t('and'),
		);
		return play.t(view.winners.length === 1 ? 'over.wins' : 'over.win', { names });
	});
</script>

<!-- One who's away shows by their faint face alone, as in the production client's ranking. -->
<GameEnd
	kit={play.kit}
	clock={play.clock}
	deadline={screen.deadline}
	{standings}
	early={view.endReason === 'not_enough_players'}
	{headline}
	seatOf={play.seatOf}
	nameOf={play.nameOf}
	labelOf={(id) => play.labelOf(id, { away: false })}
	{points}
	leading={screen.leading}
	watching={screen.watching}
	disabled={!screen.live || sending}
	onback={() => play.send('finish', hiddenWordFinish(view.round))}
>
	{#if view.history.length > 0}
		<p class="played">{play.t('over.words')}</p>
		<ul class="words">
			{#each view.history as { word, outcome, by }, i (i)}
				<li>
					<CompactChip
						icon={outcome === 'popped' ? ICONS.close : ICONS.check}
						label={by === null ? word : play.t('over.wordBy', { word, name: play.nameOf(by) })}
					/>
				</li>
			{/each}
		</ul>
	{/if}
</GameEnd>

<style>
	/* In the theme's words: under the ranking, at the sky's foot, under a bubble, the quieter ones
	   come short of 4.5:1. */
	.played {
		margin: var(--ui-space-4) 0 0;
		font: var(--ui-text-label);
	}

	.words {
		display: flex;
		flex-wrap: wrap;
		gap: var(--ui-space-2);
		margin: var(--ui-space-2) 0 0;
		padding: 0;
		list-style: none;
	}

	/* Each chip as wide as its words, never past the column. */
	.words > li {
		display: flex;
		min-width: 0;
		max-width: 100%;
	}
</style>
