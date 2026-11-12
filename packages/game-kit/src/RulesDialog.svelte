<script lang="ts">
	// A game's rules in a few numbered lines, as the production client's "?" opens them, closed with
	// "Got it".
	import Dialog from './Dialog.svelte';
	import GameButton from './GameButton.svelte';
	import type { KitTranslate } from './texts';

	let {
		kit,
		rules,
		claimBack,
		onclose,
		top,
	}: {
		kit: KitTranslate;
		/** The game's own lines, in order. */
		rules: readonly string[];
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
	{#snippet actions()}
		<GameButton look="secondary" narrow onclick={onclose}>{kit('kit.rulesClose')}</GameButton>
	{/snippet}
</Dialog>

<style>
	.rules {
		margin: 0;
		padding: 0;
		list-style: none;
		color: #fff;
	}

	li {
		display: flex;
		margin-bottom: 10px;
	}

	li:last-child {
		margin-bottom: 0;
	}

	.number {
		flex: none;
		width: 22px;
		font-weight: 800;
	}
</style>
