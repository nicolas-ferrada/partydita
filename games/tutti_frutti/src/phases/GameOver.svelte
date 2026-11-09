<script lang="ts">
	// The game's end, as the production client's: confetti, the top three on the podium, rising one
	// after another, who won as the server names them and how a tie at the top broke, everyone with
	// their place and points, who wrote each player's category, told only now, and when the room goes
	// back to the lobby, by the phase's deadline. The host may go back now. A game that ended for too
	// few players says so, with a trophy for a podium.
	import {
		Confetti,
		GameButton,
		Icon,
		ICONS,
		namesList,
		Podium,
		ScoreRow,
		secondsLeft,
		serverNow,
	} from '@partydita/game-kit';
	import { tuttiFruttiFinish, type TuttiFruttiPhaseViews } from '@partydita/protocol';
	import type { Play } from '../play';
	import { standingsIn } from '../ranked';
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
	const standings = $derived(standingsIn(view));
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
	const time = serverNow({ now: () => play.clock.now() });
	const seconds = $derived(secondsLeft(screen.deadline, time.now));
</script>

<div class="phase">
	<Confetti />
	{#if !early && standings.length > 1}
		<Podium
			top={standings.slice(0, 3).map(({ id, total, place }) => ({
				id,
				name: play.nameOf(id),
				points: play.points(total),
				place,
			}))}
		/>
	{:else}
		<span class="trophy"><Icon icon={ICONS.trophy} size={56} /></span>
	{/if}
	{#if headline !== null}
		<p class="headline" role="status">{headline}</p>
	{/if}
	{#if tiebreak !== null}
		<p class="tiebreak">{tiebreak}</p>
	{/if}
	<ol class="rows">
		{#each standings as { id, total, place } (id)}
			<li>
				<ScoreRow
					{place}
					seat={play.seatOf(id)}
					name={play.labelOf(id)}
					points={play.points(total)}
				/>
			</li>
		{/each}
	</ol>
	{#if written.length > 0}
		<p class="by">{play.t('over.categoriesBy')}</p>
		<ul class="written">
			{#each written as { id, name, by } (id)}
				<li>{play.t('over.writtenBy', { category: name, name: play.nameOf(by) })}</li>
			{/each}
		</ul>
	{/if}
	{#if seconds !== null}
		<p class="lobby">{play.kit('kit.lobbyIn', { seconds })}</p>
	{/if}
	{#if screen.hosting}
		<div class="back">
			<GameButton
				disabled={!screen.live || sending}
				onclick={() => play.send('finish', tuttiFruttiFinish(view.round))}
			>
				{play.kit('kit.toLobby')}
			</GameButton>
		</div>
	{/if}
</div>

<style>
	/* The production client's column, centered in a wider one. */
	.phase {
		position: relative;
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

	.trophy {
		display: flex;
		justify-content: center;
	}

	.headline {
		margin-top: 8px;
		font-size: 24px;
		font-weight: 900;
		line-height: 1.33;
		text-align: center;
	}

	.tiebreak,
	.written,
	.lobby {
		color: rgb(255 255 255 / 70%);
	}

	.tiebreak {
		text-align: center;
	}

	.rows {
		margin: 12px 0 0;
		padding: 0;
		list-style: none;
	}

	.by {
		margin-top: 14px;
		font-weight: 800;
	}

	.written {
		margin: 4px 0 0;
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

	.lobby {
		margin-top: 12px;
		text-align: center;
	}

	.back {
		margin-top: 12px;
	}
</style>
