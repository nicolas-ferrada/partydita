<script lang="ts">
	// One achievement as a row of the player's own profile, in a group of rows: its icon in a disc,
	// the primary's yellow once it's done, and faded on the raised tone until then; its name over
	// what it takes; and while it isn't done, how far along it is, "3/10", where its goal is more
	// than once. Only the icon fades: its words read whole either way. A screen reader hears its name
	// with whether it's unlocked.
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

<li class={{ row: true, done: achievement.done }}>
	<span class="look"><AchievementIcon id={achievement.id} size={18} /></span>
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
	/* A row of the group: a row's height at least, its icon, its words and its progress at the end,
	   a thin raised line under it but the last. */
	.row {
		position: relative;
		box-sizing: border-box;
		display: flex;
		gap: var(--ui-space-3);
		align-items: center;
		min-height: var(--ui-size-row);
		padding: var(--ui-space-2) var(--ui-space-4);
	}

	.row:not(:last-child) {
		border-bottom: var(--ui-size-divider) solid var(--ui-raised);
	}

	/* Its icon in a disc: faded on the raised tone until it's done, and in ink on the primary's yellow
	   once it is. */
	.look {
		display: grid;
		flex: none;
		place-items: center;
		width: 30px;
		height: 30px;
		border-radius: 50%;
		background: var(--ui-raised);
		color: var(--ui-muted);
	}

	.look :global(svg) {
		opacity: 0.5;
	}

	.done .look {
		background: var(--ui-primary);
		color: var(--ui-ink);
	}

	.done .look :global(svg) {
		opacity: 1;
	}

	.words {
		display: flex;
		flex: 1;
		flex-direction: column;
		min-width: 0;
	}

	.name {
		font: var(--ui-text-subheading);
	}

	.hint {
		color: var(--ui-muted);
		font: var(--ui-text-small);
	}

	.progress {
		flex: none;
		color: var(--ui-muted);
		font: var(--ui-text-body);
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
