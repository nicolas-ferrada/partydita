<script lang="ts">
	// The player's own achievements as rows: "Achievements · 5 of 24", counted from the list given,
	// then each group under its heading, in the groups' order, its rows in a group of rows. Each group
	// takes the focus, which brings it into view.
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

<section class="achievements" aria-labelledby="{id}-title">
	<h3 id="{id}-title">{i18n.t('achievements.title', achievementCount(achievements))}</h3>
	{#each groups as { group, achievements: rows }, index (group ?? '')}
		<!-- Focusable, so that Tab and a controller's d-pad, which move only between what takes the
		     focus, bring each group into view as the list scrolls: the whole list is taller than a
		     phone's screen. -->
		<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
		<div class="group" role="group" aria-labelledby="{id}-{index}" tabindex="0">
			<h4 id="{id}-{index}">{achievementGroupTitle(i18n, games, group)}</h4>
			<ul>
				{#each rows as achievement (achievement.id)}
					<AchievementRow {i18n} {achievement} />
				{/each}
			</ul>
		</div>
	{/each}
</section>

<style>
	/* The heading, then each group's, quieter, over its rows. */
	.achievements {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-3);
	}

	h3 {
		margin: 0;
		font: var(--ui-text-subheading);
	}

	.group {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-2);
		border-radius: var(--ui-radius-group);
	}

	h4 {
		margin: 0;
		color: var(--ui-muted);
		font: var(--ui-text-label);
	}

	/* Its rows, as a group of rows. */
	ul {
		margin: 0;
		padding: 0;
		border-radius: var(--ui-radius-group);
		background: var(--ui-surface);
		list-style: none;
	}

	.group:focus {
		outline: var(--ui-size-ring) solid var(--ui-ring);
		outline-offset: var(--ui-size-ring-offset);
	}

	/* A click or a tap shows no ring, and the keyboard and a gamepad do, as on every button. */
	:global(html:not([data-gamepad])) .group:focus:not(:focus-visible) {
		outline: none;
	}
</style>
