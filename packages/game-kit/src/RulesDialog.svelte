<script lang="ts">
	// A game's rules in a few numbered lines, as the production client's "?" opens them, with the
	// game's credit under them where it has one, closed with "Got it", the dialog's one action.
	import Dialog from './Dialog.svelte';
	import GameButton from './GameButton.svelte';
	import type { KitTranslate } from './texts';

	let {
		kit,
		rules,
		credit,
		claimBack,
		onclose,
		top,
	}: {
		kit: KitTranslate;
		/** The game's own lines, in order. */
		rules: readonly string[];
		/** A line under them for what the game uses that others made, as a license asks. */
		credit?: string | undefined;
		claimBack?: ((onBack: () => void) => () => void) | undefined;
		onclose: () => void;
		/** Where it sits from the top of what holds it, rather than in its middle. */
		top?: number | undefined;
	} = $props();
</script>

<Dialog title={kit('kit.rules')} {claimBack} {onclose} {top}>
	<ol class="rules">
		{#each rules as rule, i (i)}
			<li><span class="number" aria-hidden="true">{i + 1}.</span><span>{rule}</span></li>
		{/each}
	</ol>
	{#if credit}
		<p class="credit">{credit}</p>
	{/if}
	{#snippet actions()}
		<GameButton onclick={onclose}>{kit('kit.rulesClose')}</GameButton>
	{/snippet}
</Dialog>

<style>
	.rules {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-3);
		margin: 0;
		padding: 0;
		color: var(--ui-text);
		list-style: none;
	}

	li {
		display: flex;
		gap: var(--ui-space-2);
	}

	.credit {
		margin: var(--ui-space-4) 0 0;
		color: var(--ui-muted);
		font: var(--ui-text-small);
	}

	.number {
		flex: none;
		min-width: var(--ui-space-4);
		color: var(--ui-muted);
		font-weight: 700;
	}
</style>
