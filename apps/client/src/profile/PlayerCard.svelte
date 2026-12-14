<script lang="ts">
	// A player's card, as the production client's shows another player: their level and its rank,
	// the founder's badge where they're one, how much they play and win and their favorite game,
	// their numbers by game, and a row for their achievements, with how many they unlocked. Never who
	// they are: the screen around it names them as the room does, since the card's own name may be
	// another, or one the room hides while someone streams.
	//
	// The achievements' row shows every achievement as a tile, theirs in color, with no progress,
	// which is theirs, in the card's place, as a step of the frame it's in, with a round Back: they
	// take the focus as they show, on their first tile, with the frame back at its top, and Back,
	// Escape and B go back to the card, the focus on their row again.
	import { PALETTE } from '@partydita/game-kit/palette';
	import type { ProfileCard } from '@partydita/protocol';
	import { Row, Rows, type I18n } from '@partydita/ui';
	import { tick } from 'svelte';
	import type { GameRegistry } from '../gameHost/registry';
	import AchievementGrid from './AchievementGrid.svelte';
	import { achievementCount, cardAchievements } from './achievements';
	import FounderBadge from './FounderBadge.svelte';
	import LevelLine from './LevelLine.svelte';
	import { favoriteLine, gameLine, gamesLine, gameTitle } from './numbers';

	let {
		i18n,
		games,
		card,
		claimBack,
		onStep,
	}: {
		i18n: Pick<I18n, 'locale' | 't'>;
		/** The games this app has, which name theirs, and their achievements' groups. */
		games: GameRegistry;
		/** The card as the server answered it, but whose it is, which never shows here. */
		card: Omit<ProfileCard, 'user'>;
		/** Lets the achievements take Back (Escape, B) while they show, until the function it returns. */
		claimBack: (onBack: () => void) => () => void;
		/**
		 * The way back from the achievements while they show in the card's place, its frame's round
		 * Back's: none once they're back.
		 */
		onStep: (back: (() => void) | undefined) => void;
	} = $props();

	const id = $props.id();
	// "12 games · 3 won · Favorite: Trivia", as the production client joins them.
	const numbers = $derived(
		[gamesLine(i18n, card.played, card.won), favoriteLine(i18n, games, card.favorite)]
			.filter((part) => part !== undefined)
			.join(' · '),
	);
	const achievements = $derived(cardAchievements(card.achievements));
	// Whether the achievements show in the card's place, from their row, until Back.
	let showsAchievements = $state(false);
	/** The id of the achievements' row, which takes the focus again as they go. */
	const achievementsRow = `${id}-achievements`;

	/** Back from the achievements to the card, the focus on their row, which scrolls into view. */
	const back = () => {
		showsAchievements = false;
		void tick().then(() => document.getElementById(achievementsRow)?.focus());
	};

	// The frame's Back goes back while they show.
	$effect(() => {
		if (!showsAchievements) return;
		onStep(back);
		return () => onStep(undefined);
	});

	// The achievements show from the frame's top, its head with Back in view, the focus on their
	// first tile, and take Back from Escape and B while they show.
	const achievementsShow = (shown: HTMLElement) => {
		shown.closest('[role="dialog"]')?.scrollTo({ top: 0 });
		shown.querySelector<HTMLElement>('button')?.focus({ preventScroll: true });
		return claimBack(back);
	};
</script>

{#if showsAchievements}
	<div {@attach achievementsShow}>
		<AchievementGrid {i18n} {games} {achievements} />
	</div>
{/if}

<!-- Kept while the achievements show in its place, so that their row is there to go back to. -->
<div class="card" hidden={showsAchievements} style:--card-muted={PALETTE.muted}>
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
						<span class="line">{gameLine(i18n, games, totals)}</span>
					</li>
				{/each}
			</ul>
		</section>
	{/if}
	<div class="achievements">
		<Rows>
			<Row
				id={achievementsRow}
				icon="trophy"
				title={i18n.t('achievements.label')}
				value={i18n.t('achievements.count', achievementCount(achievements))}
				opens
				onclick={() => (showsAchievements = true)}
			/>
		</Rows>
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

	.card[hidden] {
		display: none;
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
