<script lang="ts">
	// The game's end, as the production client's: confetti, the top three on the podium, rising one
	// after another, who won as the server names them and how a tie at the top broke, everyone with
	// their place and points, who wrote each player's category, told only now, and when the room goes
	// back to the lobby, by the phase's deadline. The host who plays may go back now. A game that ended
	// for too few players says so, with a trophy for a podium.
	import { GameEnd, namesList, podiumShows, standingsIn } from '@partydita/game-kit';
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

	const early = $derived(view.endReason === 'not_enough_players');
	const standings = $derived(standingsIn(view, RANKING));
	const headline = $derived.by(() => {
		if (early) return play.kit('kit.notEnough');
		if (view.winners.length === 0) return null;
		const names = namesList(
			view.winners.map((id) => play.nameOf(id)),
			play.t('and'),
		);
		return play.t(view.winners.length === 1 ? 'over.wins' : 'over.win', { names });
	});
	const tiebreak = $derived(
		early || view.tiebreak === 'none'
			? null
			: play.t(view.tiebreak === 'shared' ? 'over.tiebreakShared' : 'over.tiebreakUnique'),
	);
	const written = $derived(
		view.categories.flatMap(({ id, name, by }) => (by === undefined ? [] : [{ id, name, by }])),
	);
</script>

<div class="column">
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
		labelOf={play.labelOf}
		points={play.points}
		hosting={screen.hosting}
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
</div>

<style>
	/* The production client's column, centered in a wider one. */
	.column {
		box-sizing: border-box;
		width: 100%;
		max-width: var(--kit-piece);
		margin-inline: auto;
	}

	.by {
		margin: 14px 0 0;
		font-weight: 800;
	}

	.written {
		margin: 4px 0 0;
		padding: 0;
		color: rgb(255 255 255 / 70%);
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
