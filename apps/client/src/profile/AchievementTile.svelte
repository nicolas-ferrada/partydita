<script lang="ts">
	// One achievement as a tile of a player's card, as the production client's: its icon, yellow
	// once it's done, its name under it, and how far along it is where that's given, faint until
	// it's done. Where it has a hint, it's a button whose press, a tap, a click, Enter, Space or a
	// controller's A, asks for the hint to show or hide in its place under the tiles, where the
	// production client showed it in a tooltip on a tap. A screen reader hears its name with whether
	// it's unlocked, then its hint.
	import { PALETTE } from '@partydita/game-kit/palette';
	import type { I18n } from '@partydita/ui';
	import AchievementIcon from './AchievementIcon.svelte';
	import { progressOf, type ShownAchievement } from './achievements';
	import { achievementHint, achievementName } from './achievementTexts';

	let {
		i18n,
		achievement,
		open,
		controls,
		onpress,
	}: {
		i18n: Pick<I18n, 't'>;
		achievement: ShownAchievement;
		/** Whether its hint shows. */
		open: boolean;
		/** The id of the place where its hint shows. */
		controls: string;
		/** Its press, to show its hint or hide it. */
		onpress: () => void;
	} = $props();

	const id = $props.id();
	const name = $derived(achievementName(i18n, achievement.id));
	const hint = $derived(achievementHint(i18n, achievement.id));
	const progress = $derived(progressOf(achievement));
</script>

{#snippet face()}
	<span class="face">
		<span class="look"><AchievementIcon id={achievement.id} size={28} /></span>
		<span class="name" aria-hidden="true">{name}</span>
		<span class="hidden">
			{i18n.t(achievement.done ? 'achievements.unlocked' : 'achievements.locked', { name })}
		</span>
		{#if progress}
			<span class="progress">{i18n.t('achievements.progress', progress)}</span>
		{/if}
	</span>
{/snippet}

{#if hint === null}
	<div
		class={{ tile: true, done: achievement.done }}
		style:--tile-yellow={PALETTE.yellow}
		style:--tile-muted={PALETTE.muted}
	>
		{@render face()}
	</div>
{:else}
	<button
		type="button"
		class={{ tile: true, done: achievement.done }}
		style:--tile-yellow={PALETTE.yellow}
		style:--tile-muted={PALETTE.muted}
		aria-describedby="{id}-hint"
		aria-expanded={open}
		aria-controls={controls}
		onclick={onpress}
	>
		{@render face()}
		<span id="{id}-hint" hidden>{hint}</span>
	</button>
{/if}

<style>
	/* The production client's tile: 92 px wide, the icon, 28 px, 2 px over the name, 12 px, 700, on
	   two lines at most, centered, and the progress, muted 11 px, under it. Until it's done, the icon
	   is at 45% of its strength and the name muted, where the production client fades the whole
	   tile: its words would come short of 4.5:1. The button around it is quiet until pressed. */
	.tile {
		position: relative;
		display: flex;
		justify-content: center;
		box-sizing: border-box;
		width: 92px;
		margin: 0;
		padding: 4px 2px;
		border: 0;
		border-radius: 10px;
		background: transparent;
		color: inherit;
		font: inherit;
	}

	button.tile {
		cursor: pointer;
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	@media (hover: hover) {
		button.tile:hover {
			background: rgb(255 255 255 / 8%);
		}
	}

	button.tile:active,
	button.tile[aria-expanded='true'] {
		background: rgb(255 255 255 / 10%);
	}

	button.tile:focus {
		outline: 3px solid #0b62d6;
		outline-offset: 2px;
	}

	:global(html:not([data-gamepad])) button.tile:focus:not(:focus-visible) {
		outline: none;
	}

	.face {
		display: flex;
		flex-direction: column;
		gap: 2px;
		align-items: center;
		min-width: 0;
	}

	.look {
		display: flex;
		color: var(--tile-muted);
		opacity: 0.45;
	}

	.done .look {
		color: var(--tile-yellow);
		opacity: 1;
	}

	.name {
		display: -webkit-box;
		overflow: hidden;
		font-size: 0.75rem;
		font-weight: 700;
		line-height: 1.33;
		text-align: center;
		overflow-wrap: anywhere;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 2;
		line-clamp: 2;
	}

	.tile:not(.done) .name {
		color: var(--tile-muted);
	}

	.progress {
		color: var(--tile-muted);
		font-size: 0.6875rem;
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
