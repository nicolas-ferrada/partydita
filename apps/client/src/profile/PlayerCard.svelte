<script lang="ts">
	// A player's card, as the production client's shows another player: their level and its rank,
	// the founder's badge where they're one, how much they play and win and their favorite game,
	// their numbers by game, and every achievement as a tile, theirs in color, with no progress, which
	// is theirs. Never who they are: the screen around it names them as the room does, since the
	// card's own name may be another, or one the room hides while someone streams.
	import { PALETTE } from '@partydita/game-kit/palette';
	import type { ProfileCard } from '@partydita/protocol';
	import type { I18n } from '@partydita/ui';
	import type { GameRegistry } from '../gameHost/registry';
	import AchievementGrid from './AchievementGrid.svelte';
	import { cardAchievements } from './achievements';
	import FounderBadge from './FounderBadge.svelte';
	import LevelLine from './LevelLine.svelte';
	import { favoriteLine, gameLine, gamesLine, gameTitle } from './numbers';

	let {
		i18n,
		games,
		card,
	}: {
		i18n: Pick<I18n, 'locale' | 't'>;
		/** The games this app has, which name theirs, and their achievements' groups. */
		games: GameRegistry;
		/** The card as the server answered it, but whose it is, which never shows here. */
		card: Omit<ProfileCard, 'user'>;
	} = $props();

	const id = $props.id();
	// "12 games · 3 won · Favorite: Trivia", as the production client joins them.
	const numbers = $derived(
		[gamesLine(i18n, card.played, card.won), favoriteLine(i18n, games, card.favorite)]
			.filter((part) => part !== undefined)
			.join(' · '),
	);
	const achievements = $derived(cardAchievements(card.achievements));
</script>

<div class="card" style:--card-muted={PALETTE.muted}>
	<div class="rank">
		<LevelLine {i18n} level={card.level} />
		{#if card.founder}
			<FounderBadge {i18n} />
		{/if}
	</div>
	<p class="numbers">{numbers}</p>
	{#if card.games.length > 0}
		<section aria-labelledby="{id}-games">
			<h3 id="{id}-games">{i18n.t('profile.byGame')}</h3>
			<ul>
				<!-- In the card's order, which the API leaves the server's. -->
				{#each card.games as totals, index (index)}
					<li class="totals">
						<span class="game">{gameTitle(i18n, games, totals.game)}</span>
						<span class="line">{gameLine(i18n, totals)}</span>
					</li>
				{/each}
			</ul>
		</section>
	{/if}
	<div class="achievements">
		<AchievementGrid {i18n} {games} {achievements} />
	</div>
</div>

<style>
	/* The production client's card: the level line, and the badge beside it; the numbers 12 px under
	   them; "By game", 16 px, 800, 14 px further, each game's row 6 px under the one before; and the
	   achievements 16 px under them. */
	.card {
		display: flex;
		flex-direction: column;
	}

	.rank {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 4px 8px;
	}

	p {
		margin: 0;
	}

	.numbers {
		margin-top: 12px;
	}

	section {
		margin-top: 14px;
	}

	h3 {
		margin: 0;
		font-size: 1rem;
		font-weight: 800;
	}

	ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	/* The game's name, and its line after it, or under it, at the row's end, where both don't fit
	   on one line. */
	.totals {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		justify-content: space-between;
		gap: 0 12px;
		margin-top: 6px;
	}

	.game {
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.line {
		margin-left: auto;
		color: var(--card-muted);
		font-size: 0.8125rem;
	}

	.achievements {
		margin-top: 16px;
	}
</style>
