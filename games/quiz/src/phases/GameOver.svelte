<script lang="ts">
	// The game's end, as the production client's: confetti, the top three on the podium, rising one
	// after another, or a trophy alone where the game ended early; who won as the server names them,
	// and how a tie at the top was settled; everyone at the table with their place, their points and
	// how many questions they got right, equal totals by more right answers; the audience's top,
	// where it has anyone; the game's questions, folded, each with its answer and its report, which
	// the room takes only from a seat, never from the audience; and when the room goes back to the
	// lobby, by the phase's deadline. The host who plays may go back now.
	import { Fold, GameEnd, namesList, podiumShows, standingsIn } from '@partydita/game-kit';
	import { quizFinish, type QuizPhaseViews } from '@partydita/protocol';
	import Played from '../parts/Played.svelte';
	import type { Play } from '../play';
	import { rankingOf } from '../ranked';
	import type { Reporting } from '../report';
	import type { Screen } from '../screen';

	let {
		view,
		screen,
		play,
		reporting,
		sending,
	}: {
		view: QuizPhaseViews['game_over'];
		screen: Screen;
		play: Play;
		reporting: Reporting;
		/** "Back to the lobby" is on its way. */
		sending: boolean;
	} = $props();

	const standings = $derived(standingsIn(view, rankingOf(view)));
	const early = $derived(view.endReason === 'not_enough_players');
	const headline = $derived.by(() => {
		if (early) return play.kit('kit.notEnough');
		if (view.winners.length === 0) return null;
		const names = namesList(
			view.winners.map((id) => play.nameOf(id)),
			play.t('and'),
		);
		return play.t(view.winners.length === 1 ? 'over.wonOne' : 'over.wonMany', { names });
	});
	const tiebreak = $derived.by(() => {
		if (early) return null;
		if (view.tiebreak === 'right_answers') return play.t('over.tiebreak');
		return view.tiebreak === 'shared' ? play.t('over.shared') : null;
	});
	const points = (count: number): string => play.t('points', { count });
</script>

<GameEnd
	kit={play.kit}
	clock={play.clock}
	deadline={screen.deadline}
	{standings}
	podium={podiumShows(view, standings)}
	{headline}
	detail={tiebreak}
	seatOf={play.seatOf}
	nameOf={play.nameOf}
	labelOf={(id) => play.labelOf(id, { away: false })}
	detailOf={(id) =>
		play.t('over.right', { right: view.right[id] ?? 0, total: view.history.length })}
	{points}
	hosting={screen.hosting}
	watching={screen.watching}
	disabled={!screen.live || sending}
	onback={() => play.send('finish', quizFinish())}
>
	{#if view.history.length > 0}
		<div class="played">
			<Fold title={play.t('over.questions')}>
				<Played
					history={view.history}
					{play}
					{reporting}
					seated={!screen.watching && !screen.inAudience}
				/>
			</Fold>
		</div>
	{/if}
</GameEnd>

<style>
	.played {
		margin-top: 8px;
	}
</style>
