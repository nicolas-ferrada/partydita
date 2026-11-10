<script lang="ts">
	// The player's own achievements as rows, as the production client's profile lists them:
	// "Achievements · 5 of 24", counted from the list given, then each group under its heading, in
	// the groups' order. Each group takes the focus, which brings it into view.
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
	/* The production client's: the heading, 17 px, 700, then each group's, muted, 800, 12 px under
	   the rows before it. */
	h3 {
		margin: 0;
		font-size: 1.0625rem;
		font-weight: 700;
	}

	.group {
		margin-top: 12px;
	}

	h4 {
		margin: 0;
		color: var(--list-muted);
		font-size: 0.875rem;
		font-weight: 800;
	}

	ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.group:focus {
		outline: 3px solid #0b62d6;
		outline-offset: 2px;
	}

	/* A click or a tap shows no ring, and the keyboard and a gamepad do, as on every button. */
	:global(html:not([data-gamepad])) .group:focus:not(:focus-visible) {
		outline: none;
	}
</style>
