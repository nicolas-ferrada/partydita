<script lang="ts">
	// What a finished Daily Trivia gave the player, as the production client's card under its result
	// says it, in the words of the card after a game, each part only where the server says so: "+14
	// XP", a level up, a new rank, becoming a founder, the XP bar filling from where it was, and each
	// achievement it unlocked. No confetti and no pop, as the production client's.
	import Panel from '@partydita/game-kit/Panel';
	import type { Progress } from '@partydita/protocol';
	import type { I18n } from '@partydita/ui';
	import { mineLines } from '../profile/afterGameLines';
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

<Panel>
	<div class="gains">
		<p class="xp">{lines.xp}</p>
		{#if lines.levelUp}
			<p class="up">{lines.levelUp}</p>
		{/if}
		{#if lines.newRank}
			<p>{lines.newRank}</p>
		{/if}
		{#if lines.founder}
			<p class="founder">{lines.founder}</p>
		{/if}
		<div class="bar">
			<XpBar {i18n} level={progress} was={lines.was} />
		</div>
		{#each lines.achievements as { id, text } (id)}
			<p class="achievement">{text}</p>
		{/each}
	</div>
</Panel>

<style>
	.gains {
		display: flex;
		flex-direction: column;
		gap: 4px;
	}

	p {
		margin: 0;
	}

	.xp {
		color: var(--kit-yellow);
		font-size: 20px;
		font-weight: 900;
	}

	.up {
		font-weight: 800;
	}

	.founder {
		color: var(--kit-pink);
		font-weight: 800;
	}

	.bar {
		margin: 4px 0;
	}

	.achievement {
		font-weight: 700;
	}
</style>
