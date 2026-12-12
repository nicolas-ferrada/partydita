<script lang="ts">
	// The game's end, on game-kit's (one game over for every game): its standings, who won as the
	// server names them and how a tie at the top broke, whether it ended for too few players, who wrote
	// each player's category, told only now, and the host's way back to the lobby.
	import { GameEnd, namesList, standingsIn } from '@partydita/game-kit';
	import { tuttiFruttiFinish, type TuttiFruttiPhaseViews } from '@partydita/protocol';
	import type { Play } from '../play';
	import { RANKING } from '../ranked';
	import type { Screen } from '../screen';

	let {
		view,
		screen,
		play,
		sending,
	}: {
		view: TuttiFruttiPhaseViews['game_over'];
		screen: Screen;
		play: Play;
		/** "Back to the lobby" is on its way. */
		sending: boolean;
	} = $props();

	const standings = $derived(standingsIn(view, RANKING));
	const headline = $derived.by(() => {
		if (view.winners.length === 0) return null;
		const names = namesList(
			view.winners.map((id) => play.nameOf(id)),
			play.t('and'),
		);
		return play.t(view.winners.length === 1 ? 'over.wins' : 'over.win', { names });
	});
	const tiebreak = $derived(
		view.tiebreak === 'none'
			? null
			: play.t(view.tiebreak === 'shared' ? 'over.tiebreakShared' : 'over.tiebreakUnique'),
	);
	const written = $derived(
		view.categories.flatMap(({ id, name, by }) => (by === undefined ? [] : [{ id, name, by }])),
	);
</script>

<GameEnd
	kit={play.kit}
	clock={play.clock}
	deadline={screen.deadline}
	{standings}
	early={view.endReason === 'not_enough_players'}
	{headline}
	detail={tiebreak}
	seatOf={play.seatOf}
	nameOf={play.nameOf}
	labelOf={play.labelOf}
	points={play.points}
	leading={screen.leading}
	watching={screen.watching}
	disabled={!screen.live || sending}
	onback={() => play.send('finish', tuttiFruttiFinish(view.round))}
>
	{#if written.length > 0}
		<p class="by">{play.t('over.categoriesBy')}</p>
		<ul class="written">
			{#each written as { id, name, by } (id)}
				<li>{play.t('over.writtenBy', { category: name, name: play.nameOf(by) })}</li>
			{/each}
		</ul>
	{/if}
</GameEnd>

<style>
	.by {
		margin: var(--ui-space-4) 0 0;
		font: var(--ui-text-label);
	}

	/* In the theme's words, not its quieter ones: they lie on the sky's foot, under the bubbles. */
	.written {
		margin: var(--ui-space-1) 0 0;
		padding: 0;
		list-style: none;
	}

	/* One line each, as the production client's. */
	.written li {
		overflow: hidden;
		padding: 2px 0;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
</style>
