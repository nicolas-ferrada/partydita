<script lang="ts">
	// The game's end, as the production client's: confetti, the top three on the podium, rising one
	// after another, who won as the server names them, everyone with their place and points, and when
	// the room goes back to the lobby, by the phase's deadline. The host may go back now. A game that
	// ended for too few players says so, with a trophy for a podium.
	import {
		Confetti,
		GameButton,
		Icon,
		ICONS,
		Podium,
		pointsOf,
		ScoreRow,
		secondsLeft,
		serverNow,
	} from '@partydita/game-kit';
	import { impostorFinish, type ImpostorPhaseViews } from '@partydita/protocol';
	import type { Snippet } from 'svelte';
	import type { Play } from '../play';
	import { standingsIn } from '../ranked';
	import type { Screen } from '../screen';
	import { namesList } from '../words';

	let {
		view,
		screen,
		play,
		sending,
		note,
	}: {
		view: ImpostorPhaseViews['game_over'];
		screen: Screen;
		play: Play;
		/** "Back to the lobby" is on its way. */
		sending: boolean;
		note: Snippet;
	} = $props();

	const standings = $derived(standingsIn(view));
	const podium = $derived(view.endReason !== 'not_enough_players' && standings.length > 1);
	const winners = $derived(
		namesList(
			view.winners.map((id) => play.nameOf(id)),
			play.t('and'),
		),
	);
	const time = serverNow({ now: () => play.clock.now() });
	const seconds = $derived(secondsLeft(screen.deadline, time.now));
</script>

<div class="phase">
	<Confetti />
	{#if podium}
		<Podium
			top={standings.slice(0, 3).map(({ id, total, place }) => ({
				id,
				name: play.nameOf(id),
				points: pointsOf(play.kit, total),
				place,
			}))}
		/>
	{:else}
		<span class="trophy"><Icon icon={ICONS.trophy} size={56} /></span>
	{/if}
	<p class="headline" role="status">
		{view.endReason === 'not_enough_players'
			? play.kit('kit.notEnough')
			: play.t(view.winners.length === 1 ? 'over.won' : 'over.wonMany', { names: winners })}
	</p>
	<ol class="rows">
		{#each standings as { id, total, place } (id)}
			<li>
				<ScoreRow
					{place}
					seat={play.seatOf(id)}
					name={play.labelOf(id)}
					points={pointsOf(play.kit, total)}
				/>
			</li>
		{/each}
	</ol>
	{#if seconds !== null}
		<p class="lobby">{play.kit('kit.lobbyIn', { seconds })}</p>
	{/if}
	{#if screen.hosting}
		<div class="back">
			<GameButton
				disabled={!screen.live || sending}
				onclick={() => play.send('finish', impostorFinish(view.round))}
			>
				{play.kit('kit.toLobby')}
			</GameButton>
		</div>
	{/if}
	{@render note()}
</div>

<style>
	.phase {
		position: relative;
		display: flex;
		flex-direction: column;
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

	.rows {
		margin: 12px 0 0;
		padding: 0;
		list-style: none;
	}

	.lobby {
		margin-top: 12px;
		color: rgb(255 255 255 / 70%);
		text-align: center;
	}

	.back {
		margin-top: 12px;
	}
</style>
