<script lang="ts">
	// The game's end, on game-kit's (one game over for every game): its standings, who won as the
	// server names them, or that nobody scored, whether it ended for too few players, the dilemmas
	// played, folded until opened, and the host's way back to the lobby.
	import { Fold, GameEnd, namesList, standingsIn } from '@partydita/game-kit';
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
	early={view.endReason === 'not_enough_players'}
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
		margin-top: var(--ui-space-4);
	}
</style>
