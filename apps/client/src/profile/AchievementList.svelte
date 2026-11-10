<script lang="ts">
	// The player's own achievements as rows, as the production client's profile lists them:
	// "Achievements · 5 of 24", counted from the list given, then each group under its heading, in
	// the groups' order.
	import { PALETTE } from '@partydita/game-kit/palette';
	import type { I18n } from '@partydita/ui';
	import { listedGames, type GameRegistry } from '../gameHost/registry';
	import AchievementRow from './AchievementRow.svelte';
	import { achievementCount, groupAchievements, type ShownAchievement } from './achievements';
	import { achievementGroupTitle } from './achievementTexts';

	let {
		i18n,
		games,
		achievements,
	}: {
		i18n: Pick<I18n, 'locale' | 't'>;
		/** The games this app has, which name their groups, in the registry's order. */
		games: GameRegistry;
		/** Every achievement, done or not, with its progress. */
		achievements: readonly ShownAchievement[];
	} = $props();

	const id = $props.id();
	const groups = $derived(
		groupAchievements(
			achievements,
			listedGames(games).map((game) => game.id),
		),
	);
</script>

<section class="achievements" aria-labelledby="{id}-title" style:--list-muted={PALETTE.muted}>
	<h3 id="{id}-title">{i18n.t('achievements.title', achievementCount(achievements))}</h3>
	{#each groups as { group, achievements: rows } (group ?? '')}
		<h4>{achievementGroupTitle(i18n, games, group)}</h4>
		<ul>
			{#each rows as achievement (achievement.id)}
				<AchievementRow {i18n} {achievement} />
			{/each}
		</ul>
	{/each}
</section>

<style>
	/* The production client's: the heading, 17 px, 700, then each group's, muted, 800, 12 px under
	   the rows before it. */
	h3 {
		margin: 0;
		font-size: 1.0625rem;
		font-weight: 700;
	}

	h4 {
		margin: 12px 0 0;
		color: var(--list-muted);
		font-size: 0.875rem;
		font-weight: 800;
	}

	ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}
</style>
