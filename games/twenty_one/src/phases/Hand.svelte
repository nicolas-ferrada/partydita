<script lang="ts">
	// A hand, as it's played and as it settles: one screen in the production client, its parts
	// changing with the phase. For now, the table's top, with the game's goal under its title while
	// the hand is played; as it settles, "Let's see the cards!", then, once every hand turned, the
	// verdict at the player's table, how the player's own hand ended, and everyone's points. The deck,
	// whom the player plays against, their hand and everyone else's come with their own ticket.
	import { Panel } from '@partydita/game-kit';
	import type { TwentyOneGame } from '@partydita/protocol';
	import HandResult from '../parts/HandResult.svelte';
	import Points from '../parts/Points.svelte';
	import type { Play } from '../play';
	import { sayVerdict, seatResultOf, verdictOf } from '../result';
	import type { Screen } from '../screen';

	let {
		game,
		screen,
		play,
		turned,
	}: {
		game: Extract<TwentyOneGame, { phase: 'play' | 'result' }>;
		screen: Screen;
		play: Play;
		/** Every hand turned face up, on the server's clock. */
		turned: boolean;
	} = $props();

	const caption = $derived(
		game.phase === 'result'
			? sayVerdict(
					play.t,
					play.nameOf,
					verdictOf(game.view, screen.you, { watching: screen.watching, turned }),
				)
			: play.t('table.goal'),
	);

	// The player's own result, once every hand turned: one who watches has none.
	const own = $derived(
		game.phase === 'result' && turned && !screen.watching
			? seatResultOf(game.view, screen.you)
			: null,
	);
</script>

<Panel>
	<p class="title">{play.t('table.title')}</p>
	<p class="caption">{caption}</p>
</Panel>
{#if game.phase === 'result' && turned}
	{#if own}
		<div class="own">
			<HandResult {play} result={own} hand={game.view.hand} />
		</div>
	{/if}
	<Points {play} view={game.view} />
{/if}

<style>
	p {
		margin: 0;
	}

	/* The production client's table's top: its title 18/900, and the caption under it 700. */
	.title {
		font-size: 18px;
		font-weight: 900;
	}

	.caption {
		font-weight: 700;
	}

	.own {
		margin-top: 10px;
	}
</style>
