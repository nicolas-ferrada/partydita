<script lang="ts">
	// The game's end, as the production client's: confetti, the top three on the podium, rising one
	// after another, or a trophy alone where nobody scored or the game ended early, who won as the
	// server names them, everyone with their place and points, the words played and who got each,
	// and when the room goes back to the lobby, by the phase's deadline. The host who plays may go back
	// now.
	import {
		CompactChip,
		GameEnd,
		ICONS,
		namesList,
		podiumShows,
		standingsIn,
	} from '@partydita/game-kit';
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
		if (view.endReason === 'not_enough_players') return play.kit('kit.notEnough');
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
	podium={podiumShows(view, standings)}
	{headline}
	seatOf={play.seatOf}
	nameOf={play.nameOf}
	labelOf={(id) => play.labelOf(id, { away: false })}
	{points}
	hosting={screen.hosting}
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
	.played {
		margin: 12px 0 0;
		color: rgb(255 255 255 / 70%);
		font-weight: 700;
	}

	.words {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		margin: 6px 0 0;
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
