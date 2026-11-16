<script lang="ts">
	// Rate's options past its lobby's chips, as the production client's lobby holds them: the time to
	// guess, the values it offers. It shows what the room holds, none where it holds one it doesn't
	// offer, and a press asks the room for a change.
	import { Segmented, type GameTranslate } from '@partydita/game-kit';
	import { RATE_GUESS_SECONDS, type RateOptions } from '@partydita/protocol';
	import type { en } from '../texts/en';

	let {
		t,
		options,
		onchange,
	}: {
		t: GameTranslate<typeof en>;
		options: RateOptions;
		onchange: (change: Partial<RateOptions>) => void;
	} = $props();

	const seconds = (count: number): string => t('option.seconds', { seconds: count });
</script>

<span class="label" aria-hidden="true">{t('option.rateSec')}</span>
<Segmented
	label={t('option.rateSec')}
	choices={RATE_GUESS_SECONDS}
	current={options.rateSec}
	name={seconds}
	tight
	onpick={(rateSec) => onchange({ rateSec })}
/>

<style>
	.label {
		font: var(--ui-text-label);
	}

	.label + :global(.segmented) {
		margin-top: var(--ui-space-2);
	}
</style>
