<script lang="ts">
	// One achievement as a row of the player's own profile, as the production client's: its icon,
	// yellow once it's done; its name over what it takes; and while it isn't done, how far along it
	// is, "3/10", where its goal is more than once. The whole row is faint until it's done. A screen
	// reader hears its name with whether it's unlocked.
	import { PALETTE } from '@partydita/game-kit/palette';
	import type { I18n } from '@partydita/ui';
	import AchievementIcon from './AchievementIcon.svelte';
	import { progressOf, type ShownAchievement } from './achievements';
	import { achievementHint, achievementName } from './achievementTexts';

	let {
		i18n,
		achievement,
	}: {
		i18n: Pick<I18n, 't'>;
		achievement: ShownAchievement;
	} = $props();

	const name = $derived(achievementName(i18n, achievement.id));
	const hint = $derived(achievementHint(i18n, achievement.id));
	const progress = $derived(progressOf(achievement));
</script>

<li
	class={{ row: true, done: achievement.done }}
	style:--row-yellow={PALETTE.yellow}
	style:--row-muted={PALETTE.muted}
>
	<span class="look"><AchievementIcon id={achievement.id} /></span>
	<span class="words">
		<span class="name" aria-hidden="true">{name}</span>
		<span class="hidden">
			{i18n.t(achievement.done ? 'achievements.unlocked' : 'achievements.locked', { name })}
		</span>
		{#if hint !== null}
			<span class="hint">{hint}</span>
		{/if}
	</span>
	{#if progress}
		<span class="progress">{i18n.t('achievements.progress', progress)}</span>
	{/if}
</li>

<style>
	/* The production client's row: 5 px over and under it, the icon, 24 px, 10 px to the name, 700,
	   over its hint, muted 13 px, and the progress, muted, at the end; at half its strength until
	   it's done. */
	.row {
		position: relative;
		display: flex;
		gap: 10px;
		align-items: center;
		padding: 5px 0;
		opacity: 0.5;
	}

	.row.done {
		opacity: 1;
	}

	.look {
		display: flex;
		flex: none;
		color: var(--row-muted);
	}

	.done .look {
		color: var(--row-yellow);
	}

	.words {
		display: flex;
		flex: 1;
		flex-direction: column;
		min-width: 0;
	}

	.name {
		font-size: 0.875rem;
		font-weight: 700;
	}

	.hint {
		color: var(--row-muted);
		font-size: 0.8125rem;
	}

	.progress {
		flex: none;
		color: var(--row-muted);
		font-size: 0.875rem;
		white-space: nowrap;
	}

	/* For screen readers only. */
	.hidden {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip: rect(0 0 0 0);
		white-space: nowrap;
	}
</style>
