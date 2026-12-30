<script lang="ts">
	// A whole screen that says one thing and what to do about it: why the event can't be played now,
	// or that it's on its way.
	import type { Expression } from '@partydita/game-kit/CharacterFigure';
	import { Button } from '@partydita/ui';
	import Backdrop from './Backdrop.svelte';
	import Figure from './Figure.svelte';
	import { characterOf } from './look';

	let {
		title,
		how,
		mood,
		action,
		other,
	}: {
		title: string;
		/** What to do, or what happened, in quieter words. */
		how?: string;
		/** The face of whoever says it, or nobody, as while something is on its way. */
		mood?: Expression;
		action?: { readonly label: string; readonly run: () => void };
		/** A lesser way out, under it. */
		other?: { readonly label: string; readonly run: () => void };
	} = $props();
</script>

<Backdrop plaza={mood !== undefined} />
<main>
	{#if mood}
		<div class="teller">
			<Figure character={characterOf('teller')} expression={mood} motion="idle" />
		</div>
	{/if}
	<div role="status"><h1>{title}</h1></div>
	{#if how}<p>{how}</p>{/if}
	{#if action}<Button onclick={action.run}>{action.label}</Button>{/if}
	{#if other}<Button variant="link" onclick={other.run}>{other.label}</Button>{/if}
</main>

<style>
	main {
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: var(--ui-space-5);
		max-width: 420px;
		min-height: calc(100vh / var(--ui-scale));
		margin: 0 auto;
		padding: var(--ui-space-6);
		text-align: center;
	}

	.teller {
		width: 128px;
	}

	h1 {
		font: var(--ui-text-title);
		text-wrap: balance;
	}
</style>
