<script lang="ts">
	// The host's pace for a game, as the production client's lobby offers it: quick, normal and long,
	// each with about how long it plays, the one the room's options match picked, and none, with
	// "Custom" under them, once the host changed an option a pace sets. Pressing the picked one asks
	// for it again, so that a pick still on its way never wins over it.
	import { paceLength, paceName, PACES, type Pace } from './pace';
	import Segmented from './Segmented.svelte';
	import type { KitTranslate } from './texts';

	let {
		kit,
		minutes,
		current,
		onpick,
	}: {
		kit: KitTranslate;
		/** About how long each pace plays, in minutes. */
		minutes: Readonly<Record<Pace, number>>;
		/**
		 * The pace the room's options match, null when they match none, and undefined while the room
		 * holds none of the game's options, as before it's picked.
		 */
		current: Pace | null | undefined;
		onpick: (pace: Pace) => void;
	} = $props();
</script>

<div class="pace">
	<span class="label" aria-hidden="true">{kit('kit.pace')}</span>
	<Segmented label={kit('kit.pace')} choices={PACES} current={current ?? undefined} {onpick}>
		{#snippet segment(pace)}
			<span class="name">{paceName(kit, pace)}</span>
			<span class="length">{paceLength(kit, minutes[pace])}</span>
		{/snippet}
	</Segmented>
	{#if current === null}
		<span class="custom">{kit('kit.custom')}</span>
	{/if}
</div>

<style>
	.pace {
		display: flex;
		flex-direction: column;
	}

	.label {
		margin-bottom: 6px;
		color: var(--kit-muted);
	}

	.name {
		font-weight: 700;
	}

	.length {
		font-size: 11px;
	}

	.custom {
		margin-top: 4px;
		color: var(--kit-muted);
		font-size: 12px;
		text-align: center;
	}
</style>
