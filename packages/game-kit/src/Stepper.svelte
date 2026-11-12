<script lang="ts" generics="Value">
	// A count a lobby steps through, as the production client's rounds: its label, then "−", the
	// value the room holds and "+", each step a press that asks the room for the one before or after
	// it. Each end can't be stepped past.
	import IconButton from './IconButton.svelte';
	import { ICONS } from './icons';

	let {
		label,
		values,
		current,
		name,
		less,
		more,
		onpick,
	}: {
		label: string;
		/** Every value, in order. */
		values: readonly Value[];
		/** The one the room holds. */
		current: Value | undefined;
		/** A value as it shows. */
		name: (value: Value) => string;
		/** "−", "+", for screen readers. */
		less: string;
		more: string;
		onpick: (value: Value) => void;
	} = $props();

	const id = $props.id();
	const at = $derived(current === undefined ? -1 : values.indexOf(current));
	const step = (by: number): void => {
		const next = values[at + by];
		if (at >= 0 && next !== undefined) onpick(next);
	};
</script>

<div class="stepper" role="group" aria-labelledby="{id}-label">
	<span id="{id}-label" class="label">{label}</span>
	<IconButton icon={ICONS.remove} label={less} disabled={at <= 0} onclick={() => step(-1)} />
	<span class="value" aria-live="polite">{current === undefined ? '' : name(current)}</span>
	<IconButton
		icon={ICONS.add}
		label={more}
		disabled={at < 0 || at >= values.length - 1}
		onclick={() => step(1)}
	/>
</div>

<style>
	.stepper {
		display: flex;
		align-items: center;
		gap: var(--ui-space-1);
		min-height: var(--ui-size-row);
		color: var(--ui-text);
	}

	.stepper :global(.icon-button:not(:disabled)) {
		color: var(--ui-text);
	}

	.label {
		flex: 1;
		min-width: 0;
		font: var(--ui-text-label);
	}

	.value {
		min-width: 3ch;
		font: var(--ui-text-heading);
		text-align: center;
	}
</style>
