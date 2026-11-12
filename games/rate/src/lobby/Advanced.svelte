<script lang="ts">
	// Rate's advanced options, as the production client's lobby holds them and nothing else: the
	// rounds, the time to write and the time to guess, each the values it offers. Each shows what the
	// room holds, none where it holds one it doesn't offer, and a press asks the room for a change.
	import { Segmented, type GameTranslate } from '@partydita/game-kit';
	import { RATE_GUESS_SECONDS, RATE_WRITE_SECONDS, type RateOptions } from '@partydita/protocol';
	import type { en } from '../texts/en';
	import { ROUND_CHOICES } from './options';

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

<span class="label" aria-hidden="true">{t('option.rounds')}</span>
<Segmented
	label={t('option.rounds')}
	choices={ROUND_CHOICES}
	current={options.rounds}
	tight
	onpick={(rounds) => onchange({ rounds })}
/>
<span class="label spaced" aria-hidden="true">{t('option.writeSec')}</span>
<Segmented
	label={t('option.writeSec')}
	choices={RATE_WRITE_SECONDS}
	current={options.writeSec}
	name={seconds}
	tight
	onpick={(writeSec) => onchange({ writeSec })}
/>
<span class="label spaced" aria-hidden="true">{t('option.rateSec')}</span>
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

	.spaced {
		margin-top: var(--ui-space-4);
	}

	.label + :global(.segmented) {
		margin-top: var(--ui-space-2);
	}
</style>
