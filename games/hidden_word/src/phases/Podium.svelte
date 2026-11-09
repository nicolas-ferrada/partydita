<script lang="ts">
	// The game's end, as the production client's: confetti, the top three on the podium, rising one
	// after another, or a trophy alone where nobody scored or the game ended early, who won as the
	// server names them, everyone with their place and points, the words played and who got each,
	// and when the room goes back to the lobby, by the phase's deadline. The host may go back now.
	import { GameEnd, Icon, ICONS as KIT_ICONS, nameOf, namesList } from '@partydita/game-kit';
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
</script>

<GameEnd
	kit={play.kit}
	clock={play.clock}
	deadline={screen.deadline}
	{standings}
	podium={podiumShows(view)}
	{headline}
	seatOf={play.seatOf}
	nameOf={play.nameOf}
	labelOf={(id) => nameOf(play.kit, play.nameOf(id), { you: id === screen.you })}
	{points}
	hosting={screen.hosting}
	disabled={!screen.live || sending}
	onback={() => play.send('finish', hiddenWordFinish(view.round))}
>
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
</style>
