<script lang="ts">
	// The game's end, as the production client's: confetti, the top three on the podium, rising one
	// after another, or a trophy alone where nobody scored or the game ended early, who won as the
	// server names them, everyone with their place and points, the dilemmas played, folded until
	// opened, and when the room goes back to the lobby, by the phase's deadline. The host who
	// plays may go back now.
	import { Fold, GameEnd, namesList, podiumShows, standingsIn } from '@partydita/game-kit';
	import { dilemmaFinish, type DilemmaPhaseViews } from '@partydita/protocol';
	import History from '../parts/History.svelte';
	import type { Play } from '../play';
	import type { Screen } from '../screen';

	let {
		view,
		screen,
		play,
		sending,
	}: {
		view: DilemmaPhaseViews['game_over'];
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
	onback={() => play.send('finish', dilemmaFinish())}
>
	{#if view.history.length > 0}
		<div class="played">
			<Fold title={play.t('over.dilemmas')}>
				<History history={view.history} letters={[play.t('over.a'), play.t('over.b')]} />
			</Fold>
		</div>
	{/if}
</GameEnd>

<style>
	.played {
		margin-top: 8px;
	}
</style>
