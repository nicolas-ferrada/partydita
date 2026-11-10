<script lang="ts">
	// One category's field on the player's sheet as a stream page draws it, where their answer never
	// comes, as the production client covers it: the field's box, with the category's name risen to
	// its top as a field's label rises over an answer, in sky with a person before it for a player's
	// or the host's own; "Hidden on stream", compact, where the answer would be; and the category's
	// hint under it. Nothing in it can be typed in or pressed.
	import { HiddenOnStream, Icon } from '@partydita/game-kit';
	import type { TuttiFruttiCategory } from '@partydita/protocol';
	import { ownCategory } from '../categories';
	import { ICONS } from '../icons';
	import type { Play } from '../play';

	let { category, play }: { category: TuttiFruttiCategory; play: Play } = $props();

	const own = $derived(ownCategory(category.id));
</script>

<div class={{ field: true, covered: true, sky: own }}>
	<div class="box">
		{#if own}
			<span class="side"><Icon icon={ICONS.person} size={20} /></span>
		{/if}
		<span class={{ words: true, leading: own }}>
			<span class="label">{category.name}</span>
			<span class="answer"><HiddenOnStream kit={play.kit} compact /></span>
		</span>
	</div>
	{#if category.hint !== undefined}
		<p class="helper">{category.hint}</p>
	{/if}
</div>

<style>
	/* As game-kit's field draws its box, label and helper, with no field in it. */
	.box {
		display: flex;
		align-items: center;
		height: 56px;
		border-radius: 16px;
		background: rgb(255 255 255 / 10%);
	}

	.words {
		display: flex;
		flex: 1;
		flex-direction: column;
		justify-content: center;
		min-width: 0;
		padding: 0 16px;
	}

	.words.leading {
		padding-left: 4px;
	}

	/* A label risen over what the field holds: three quarters of its 16 px. */
	.label {
		overflow: hidden;
		color: var(--kit-muted);
		font-size: 12px;
		line-height: 16px;
		letter-spacing: 0.4px;
		white-space: nowrap;
		text-overflow: ellipsis;
	}

	.answer {
		display: flex;
		min-width: 0;
	}

	.side {
		display: flex;
		flex: none;
		align-items: center;
		justify-content: center;
		width: 48px;
		height: 100%;
	}

	.sky .label,
	.sky .side {
		color: var(--kit-sky);
	}

	.helper {
		margin: 4px 0 0;
		padding: 0 16px;
		color: var(--kit-on-surface-variant);
		font-size: 12px;
		line-height: 16px;
		letter-spacing: 0.4px;
	}
</style>
