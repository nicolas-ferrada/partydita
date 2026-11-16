<script lang="ts">
	// What a finished Daily Trivia gave the player, on a card, as the production client's under its
	// result says it, in the words of the card after a game, each part only where the server says
	// so: "+14 XP", in the theme's success, as whatever a player won, and the coins beside it; a level up, a new rank,
	// becoming a founder, the XP bar filling from where it was, and each achievement it unlocked. No
	// confetti and no pop, as the production client's.
	import type { Progress } from '@partydita/protocol';
	import { Card, type I18n } from '@partydita/ui';
	import { mineLines } from '../profile/afterGameLines';
	import Coins from '../profile/Coins.svelte';
	import XpBar from '../profile/XpBar.svelte';

	let {
		i18n,
		progress,
	}: {
		i18n: Pick<I18n, 't'>;
		/** What the play gave, as the server sent it. */
		progress: Progress;
	} = $props();

	// No guest's line: the production client's has none here.
	const lines = $derived(mineLines(i18n, progress, false));
</script>

<Card>
	<div class="gains">
		<div class="first">
			<p class="xp">{lines.xp}</p>
			{#if lines.coins}
				<span class="coins"
					><Coins text={lines.coins.text} label={lines.coins.label} size={20} /></span
				>
			{/if}
		</div>
		{#if lines.levelUp}
			<p class="strong">{lines.levelUp}</p>
		{/if}
		{#if lines.newRank}
			<p>{lines.newRank}</p>
		{/if}
		{#if lines.founder}
			<p class="strong">{lines.founder}</p>
		{/if}
		<div class="bar">
			<XpBar {i18n} level={progress} was={lines.was} />
		</div>
		{#each lines.achievements as { id, text } (id)}
			<p class="strong">{text}</p>
		{/each}
	</div>
</Card>

<style>
	.gains {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-1);
	}

	p {
		margin: 0;
	}

	/* The XP, then the coins beside it. */
	.first {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--ui-space-1) var(--ui-space-3);
	}

	.coins {
		font: var(--ui-text-subheading);
	}

	.xp {
		color: var(--ui-success);
		font: var(--ui-text-heading);
	}

	.strong {
		font-weight: 700;
	}

	.bar {
		margin: var(--ui-space-1) 0;
	}
</style>
