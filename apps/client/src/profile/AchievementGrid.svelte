<script lang="ts">
	// A player's achievements as tiles, as the production client's card shows them: "Achievements · 5
	// of 24", counted from the list given, then each group under its heading, its tiles side by side
	// and centered. A press on a tile shows its hint in place under its group's tiles, one at a time,
	// and the same press hides it, so that nothing hangs on hover.
	import { PALETTE } from '@partydita/game-kit/palette';
	import type { I18n } from '@partydita/ui';
	import { listedGames, type GameRegistry } from '../gameHost/registry';
	import AchievementTile from './AchievementTile.svelte';
	import { achievementCount, groupAchievements, type ShownAchievement } from './achievements';
	import { achievementGroupTitle, achievementHint } from './achievementTexts';
	import { hintAfterPress } from './tileHint';

	let {
		i18n,
		games,
		achievements,
	}: {
		i18n: Pick<I18n, 'locale' | 't'>;
		/** The games this app has, which name their groups, in the registry's order. */
		games: GameRegistry;
		/** The achievements to show, done or not, as a card's (`cardAchievements`). */
		achievements: readonly ShownAchievement[];
	} = $props();

	const id = $props.id();
	const groups = $derived(
		groupAchievements(
			achievements,
			listedGames(games).map((game) => game.id),
		),
	);
	/** The achievement whose hint shows, if any. */
	let shown = $state<string | null>(null);
</script>

<section class="achievements" aria-labelledby="{id}-title" style:--grid-muted={PALETTE.muted}>
	<h3 id="{id}-title">{i18n.t('achievements.title', achievementCount(achievements))}</h3>
	{#each groups as { group, achievements: tiles }, index (group ?? '')}
		{@const hint =
			shown !== null && tiles.some((tile) => tile.id === shown)
				? achievementHint(i18n, shown)
				: null}
		<h4>{achievementGroupTitle(i18n, games, group)}</h4>
		<ul>
			{#each tiles as achievement (achievement.id)}
				<li>
					<AchievementTile
						{i18n}
						{achievement}
						open={shown === achievement.id}
						controls="{id}-hint-{index}"
						onpress={() => (shown = hintAfterPress(shown, achievement.id))}
					/>
				</li>
			{/each}
		</ul>
		<p id="{id}-hint-{index}" class="hint" hidden={hint === null}>{hint}</p>
	{/each}
</section>

<style>
	/* The production client's: the heading, 16 px, 800, 10 px over the tiles; each group's, centered,
	   muted, 12 px, 800, 8 px under the tiles before it and 6 px over its own; the tiles 6 px apart
	   side by side and 10 px apart from one line to the next. */
	h3 {
		margin: 0 0 10px;
		font-size: 1rem;
		font-weight: 800;
	}

	h4 {
		margin: 0;
		padding: 8px 0 6px;
		color: var(--grid-muted);
		font-size: 0.75rem;
		font-weight: 800;
		text-align: center;
	}

	ul {
		display: flex;
		flex-wrap: wrap;
		gap: 10px 6px;
		justify-content: center;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	/* Under its group's tiles, as wide as it says, in the middle. */
	.hint {
		box-sizing: border-box;
		width: fit-content;
		max-width: 100%;
		margin: 8px auto 0;
		padding: 6px 10px;
		border-radius: 8px;
		background: rgb(255 255 255 / 10%);
		font-size: 0.8125rem;
		line-height: 1.33;
		text-align: center;
	}

	.hint[hidden] {
		display: none;
	}
</style>
