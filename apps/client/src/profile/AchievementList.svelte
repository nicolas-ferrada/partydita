<script lang="ts">
	// The player's own achievements as rows, each group under its heading, in the groups' order, its
	// rows in a group of rows: a step of "Your profile", whose frame their count heads (`ProfileView`).
	// Each group takes the focus, which brings it into view.
	import type { I18n } from '@partydita/ui';
	import { listedGames, type GameRegistry } from '../gameHost/registry';
	import AchievementRow from './AchievementRow.svelte';
	import { groupAchievements, type ShownAchievement } from './achievements';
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

<div class="achievements">
	{#each groups as { group, achievements: rows }, index (group ?? '')}
		<!-- Focusable, so that Tab and a controller's d-pad, which move only between what takes the
		     focus, bring each group into view as the list scrolls: the whole list is taller than a
		     phone's screen. -->
		<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
		<div class="group" role="group" aria-labelledby="{id}-{index}" tabindex="0">
			<h3 id="{id}-{index}">{achievementGroupTitle(i18n, games, group)}</h3>
			<ul>
				{#each rows as achievement (achievement.id)}
					<AchievementRow {i18n} {achievement} />
				{/each}
			</ul>
		</div>
	{/each}
</div>

<style>
	/* Each group's heading, quiet, over its rows. */
	.achievements {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-3);
	}

	.group {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-2);
		border-radius: var(--ui-radius-group);
	}

	h3 {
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
