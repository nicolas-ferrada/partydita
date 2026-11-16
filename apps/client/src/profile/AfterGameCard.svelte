<script lang="ts">
	// The card after a game, as the production client's, on a sheet's tone: what the player's last
	// game gave them, the XP popping in, and the coins beside it; a level up under confetti, the card's border the primary's
	// yellow, the tip's pink otherwise; the part the Daily Trivia doubled, a new rank and becoming a
	// founder, where the news says so; the bar filling
	// from where it was, from empty on a level up; where a guest could keep it, how; and each
	// achievement it unlocked, coming in one after another. Under it, who else went up a level. A
	// press anywhere on it closes it, and so does its close button, which Tab and the d-pad reach,
	// never focused by itself, and which gives the focus back to where it came from as the card goes.
	// Screen readers hear its words as a status. With less motion, nothing moves.
	import Confetti from '@partydita/game-kit/Confetti';
	import Enter from '@partydita/game-kit/Enter';
	import { ICONS } from '@partydita/game-kit/icons';
	import Pop from '@partydita/game-kit/Pop';
	import type { I18n } from '@partydita/ui';
	import AchievementIcon from './AchievementIcon.svelte';
	import Coins from './Coins.svelte';
	import { mineLines, othersLine } from './afterGameLines';
	import { raisedLevel, type AfterGameNews } from './afterGameNews';
	import { FOUNDER_ICON, INFO_ICON, LEVEL_UP_ICON } from './profileIcons';
	import XpBar from './XpBar.svelte';

	let {
		i18n,
		news,
		guest,
		onClose,
	}: {
		i18n: Pick<I18n, 't'>;
		/** What it shows, or null while it's closed. */
		news: AfterGameNews | null;
		/** The player is a guest who could keep what they play by signing in here. */
		guest: boolean;
		onClose: () => void;
	} = $props();

	const mine = $derived(news?.mine ?? null);
	const up = $derived(mine !== null && raisedLevel(mine));
	const lines = $derived(mine && mineLines(i18n, mine, guest));
	const others = $derived(news && othersLine(i18n, news.others));

	let card = $state<HTMLElement>();
	// Where the keyboard or the d-pad brought the focus onto the card from.
	let from: HTMLElement | null = null;
	const keepFrom = (event: FocusEvent): void => {
		const before = event.relatedTarget;
		if (before instanceof HTMLElement && !card?.contains(before)) from = before;
	};
	// Before the card goes, while its button is still there to have the focus.
	$effect.pre(() => {
		if (news !== null || card === undefined) return;
		const focused = document.activeElement;
		if (focused instanceof HTMLElement && card.contains(focused)) {
			if (from?.isConnected) from.focus();
			else focused.blur();
		}
		from = null;
	});
</script>

<!-- An icon, filled in its text's color, as a look beside the words: screen readers skip it. -->
{#snippet icon(d: string, size: number)}
	<svg
		class="icon"
		viewBox="0 0 24 24"
		width={size}
		height={size}
		aria-hidden="true"
		focusable="false"
	>
		<path {d} />
	</svg>
{/snippet}

<div
	class={{ card: true, open: news !== null, up, mine: mine !== null }}
	bind:this={card}
	onfocusin={keepFrom}
>
	{#if news !== null}
		<!-- Under the words, the whole card, for a finger or a mouse: the keyboard, a controller and
		     screen readers have its close button instead, which takes no more of the screen than its
		     mark, so that the d-pad finds it wherever the card lies over the bar's controls. -->
		<div class="press" aria-hidden="true" onclick={onClose}></div>
		<button type="button" class="close" aria-label={i18n.t('afterGame.close')} onclick={onClose}>
			{@render icon(ICONS.close.d, 18)}
		</button>
	{/if}
	<!-- There while the card is closed too, so that a screen reader reads each news as it shows. -->
	<div class="words" role="status">
		{#if mine && lines}
			<div class="first">
				<Pop trigger={`xp:${mine.xp}:${mine.level}`} to={1.25} inline>
					<span class="xp">{lines.xp}</span>
				</Pop>
				{#if lines.coins}
					<span class="coins"
						><Coins text={lines.coins.text} label={lines.coins.label} size={20} /></span
					>
				{/if}
			</div>
			{#if lines.levelUp}
				<Pop trigger={`level:${mine.level}`} to={1.2} inline>
					<p class="level">{lines.levelUp}</p>
				</Pop>
			{/if}
			{#if lines.daily}
				<p class="daily">{lines.daily}</p>
			{/if}
			{#if lines.newRank}
				<p class="rank">{lines.newRank}</p>
			{/if}
			{#if lines.founder}
				<p class="founder">
					<span class="look">{@render icon(FOUNDER_ICON, 20)}</span>
					{lines.founder}
				</p>
			{/if}
			<div class="bar">
				{#key mine}
					<XpBar {i18n} level={mine} was={lines.was} />
				{/key}
			</div>
			{#if lines.guest}
				<p class="guest">
					<span class="look">{@render icon(INFO_ICON, 18)}</span>
					{lines.guest}
				</p>
			{/if}
			{#key mine}
				{#each lines.achievements as achievement, i (i)}
					<Enter delay={300 + 150 * i}>
						<p class="achievement">
							<span class="look"><AchievementIcon id={achievement.id} size={20} /></span>
							{achievement.text}
						</p>
					</Enter>
				{/each}
			{/key}
		{/if}
		{#if others}
			{#if mine}
				<hr />
			{/if}
			<p class="others">
				<span class="look">{@render icon(LEVEL_UP_ICON, 18)}</span>
				{others}
			</p>
		{/if}
	</div>
	{#if up}
		{#key mine}
			<Confetti />
		{/key}
	{/if}
</div>

<style>
	/* The production client's card, in the theme's tones: its back, its rounded corners, its border
	   in the tip's pink or, on a level up, the primary's yellow, its shadow, and 12 px over it, 12 to its right, 14 under it and 16 to its left; at most 460 px wide.
	   Closed, it's nothing to see or press, and only its words' status stays. */
	.card {
		position: relative;
		box-sizing: border-box;
		width: 100%;
		max-width: 460px;
		overflow: hidden;
		color: var(--ui-text);
		font-size: 0.875rem;
		line-height: 1.3;
		pointer-events: none;
	}

	.card.open {
		padding: 12px 12px 14px 16px;
		border: 2px solid var(--ui-tip);
		border-radius: 18px;
		background: var(--ui-sheet);
		box-shadow: var(--ui-lift-2);
		pointer-events: auto;
	}

	.card.open.up {
		border-color: var(--ui-primary);
	}

	/* The whole card takes a press. No double-tap zoom, so a tap closes it at once. */
	.press {
		position: absolute;
		inset: 0;
		cursor: pointer;
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	@media (hover: hover) {
		.press:hover {
			background: rgb(var(--ui-text-rgb) / 4%);
		}
	}

	/* Its mark at the end of the first line, as the production client's, 12 px from the edge, in a
	   round button as wide as a finger. */
	.close {
		position: absolute;
		z-index: 1;
		top: 2px;
		right: 1px;
		display: grid;
		place-items: center;
		width: 40px;
		height: 40px;
		margin: 0;
		padding: 0;
		border: 0;
		border-radius: 50%;
		background: transparent;
		color: var(--ui-muted);
		cursor: pointer;
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	/* Beside the XP, centered on its taller line. */
	.card.mine .close {
		top: 7px;
	}

	.close:focus {
		outline: var(--ui-size-ring) solid var(--ui-ring);
		outline-offset: calc(-1 * var(--ui-size-ring));
	}

	/* A click or a tap shows no ring, and the keyboard and a gamepad do, as on every button. */
	:global(html:not([data-gamepad])) .close:focus:not(:focus-visible) {
		outline: none;
	}

	/* Over what takes a press, letting every press through to it. */
	.words {
		position: relative;
		pointer-events: none;
	}

	p {
		margin: 0;
	}

	.look {
		flex: none;
	}

	.icon {
		display: block;
		fill: currentColor;
	}

	/* The XP, then the coins beside it. */
	.first {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--ui-space-1) var(--ui-space-3);
		padding-right: 26px;
	}

	.coins {
		font: var(--ui-text-subheading);
	}

	.xp {
		color: var(--ui-primary);
		font-size: 1.375rem;
		font-weight: 900;
	}

	.level {
		font-size: 1.25rem;
		font-weight: 900;
	}

	/* What the Daily Trivia doubled, as points won: the theme's success. */
	.daily {
		padding-top: 2px;
		color: var(--ui-success);
		font-weight: 800;
	}

	.rank {
		padding-top: 2px;
		color: var(--ui-primary);
		font-weight: 800;
	}

	.founder {
		display: flex;
		align-items: center;
		gap: 8px;
		padding-top: 4px;
		color: var(--ui-tip);
		font-weight: 800;
	}

	.bar {
		margin-top: 8px;
	}

	.guest {
		display: flex;
		align-items: flex-start;
		gap: 8px;
		padding-top: 8px;
		color: var(--ui-muted);
		font-size: 0.8125rem;
	}

	.achievement {
		display: flex;
		align-items: center;
		gap: 8px;
		padding-top: 6px;
		font-weight: 700;
	}

	.achievement .look {
		color: var(--ui-primary);
	}

	hr {
		margin: 8px 0 9px;
		border: 0;
		border-top: var(--ui-size-divider) solid var(--ui-raised);
	}

	/* White alone, with the close mark at its end; muted under the player's own news. */
	.others {
		display: flex;
		align-items: center;
		gap: 8px;
		padding-right: 26px;
		font-weight: 700;
	}

	.card.mine .others {
		padding-right: 0;
		color: var(--ui-muted);
	}

	.others .look {
		color: var(--ui-success);
	}
</style>
