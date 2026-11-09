<script lang="ts">
	// The game's end, as the production client's: confetti, the top three on the podium, rising one
	// after another, or a trophy alone where nobody scored or the game ended early, who won as the
	// server names them, everyone with their place and points, the words played and who got each,
	// and when the room goes back to the lobby, by the phase's deadline. The host may go back now.
	import {
		Confetti,
		GameButton,
		Icon,
		ICONS as KIT_ICONS,
		nameOf,
		namesList,
		Podium,
		ScoreRow,
		secondsLeft,
		serverNow,
	} from '@partydita/game-kit';
	import { hiddenWordFinish, type HiddenWordPhaseViews } from '@partydita/protocol';
	import { ICONS } from '../icons';
	import { podiumShows } from '../over';
	import type { Play } from '../play';
	import { standingsIn } from '../ranked';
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
	const time = serverNow({ now: () => play.clock.now() });
	const seconds = $derived(secondsLeft(screen.deadline, time.now));
</script>

<div class="phase">
	<Confetti />
	{#if podiumShows(view)}
		<Podium
			top={standings.slice(0, 3).map(({ id, total, place }) => ({
				id,
				name: play.nameOf(id),
				points: points(total),
				place,
			}))}
		/>
	{:else}
		<span class="trophy"><Icon icon={KIT_ICONS.trophy} size={56} /></span>
	{/if}
	<p class="headline" role="status">{headline}</p>
	<ol class="rows">
		{#each standings as { id, total, place } (id)}
			<li>
				<ScoreRow
					{place}
					seat={play.seatOf(id)}
					name={nameOf(play.kit, play.nameOf(id), { you: id === screen.you })}
					points={points(total)}
				/>
			</li>
		{/each}
	</ol>
	{#if view.history.length > 0}
		<p class="played">{play.t('over.words')}</p>
		<ul class="words">
			{#each view.history as { word, outcome, by }, i (i)}
				<li class="word">
					<span class="mark">
						<Icon icon={outcome === 'popped' ? KIT_ICONS.close : ICONS.check} size={16} />
					</span>
					<span class="label">
						{by === null ? word : play.t('over.wordBy', { word, name: play.nameOf(by) })}
					</span>
				</li>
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
				onclick={() => play.send('finish', hiddenWordFinish(view.round))}
			>
				{play.kit('kit.toLobby')}
			</GameButton>
		</div>
	{/if}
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

	.played {
		margin-top: 12px;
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

	/* A compact chip, as Material draws one, its icon in the theme's pink, that never grows past its
	   column. */
	.word {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		box-sizing: border-box;
		max-width: 100%;
		height: 28px;
		padding: 0 8px 0 6px;
		border: 1px solid var(--kit-outline-variant);
		border-radius: 8px;
		color: var(--kit-on-surface);
		font-size: 14px;
		font-weight: 500;
	}

	.mark {
		display: inline-flex;
		flex: none;
		color: var(--kit-pink);
	}

	.label {
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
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
