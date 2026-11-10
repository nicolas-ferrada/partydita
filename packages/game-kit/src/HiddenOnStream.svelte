<script lang="ts">
	// "Hidden on stream", as the production client draws it on a stream page wherever a game would
	// have drawn the player's private view, which never reaches it: an eye crossed out and the words,
	// in white at 75%, heavy. Full size, centered in a panel, as for a card of the player's own; or
	// compact, inline, where it takes a row's place, as an answer in a list.
	import Icon from './Icon.svelte';
	import { ICONS } from './icons';
	import Panel from './Panel.svelte';
	import type { KitTranslate } from './texts';

	let {
		kit,
		compact = false,
	}: {
		kit: KitTranslate;
		/** Inline, in a row's place, rather than full size in a panel. */
		compact?: boolean;
	} = $props();
</script>

{#snippet said()}
	<span class={{ hidden: true, compact }}>
		<Icon icon={ICONS.visibilityOff} size={compact ? 18 : 28} />
		<span class="words">{kit('kit.hiddenOnStream')}</span>
	</span>
{/snippet}

{#if compact}
	{@render said()}
{:else}
	<Panel>
		<div class="full">{@render said()}</div>
	</Panel>
{/if}

<style>
	.hidden {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		max-width: 100%;
		color: rgb(255 255 255 / 75%);
		font-size: 17px;
		font-weight: 700;
		line-height: 1.3;
	}

	.compact {
		font-size: 14px;
	}

	.words {
		min-width: 0;
	}

	/* With the panel's own 14 px, 28 px over and under the words and 16 px at their sides, as the
	   production client pads it. */
	.full {
		display: flex;
		justify-content: center;
		padding: 14px 2px;
		text-align: center;
	}
</style>
