<script lang="ts">
	// 21's advanced options, as the production client's lobby holds them and nothing else: the hands,
	// the presets' own, the time to decide, and whether the last hand counts double. Each shows what
	// the room holds, a number it doesn't offer pressing none, and a press asks the room for a change.
	import { Segmented, Switch, type GameTranslate, type KitTranslate } from '@partydita/game-kit';
	import type { TwentyOneOptions } from '@partydita/protocol';
	import type { en } from '../texts/en';
	import { DECIDE_CHOICES, HAND_CHOICES } from './options';

	let {
		t,
		kit,
		options,
		onchange,
	}: {
		t: GameTranslate<typeof en>;
		kit: KitTranslate;
		/** As the room holds them. */
		options: TwentyOneOptions;
		/** Asks for these options changed. */
		onchange: (change: Partial<TwentyOneOptions>) => void;
	} = $props();
</script>

<span class="label" aria-hidden="true">{t('option.hands')}</span>
<Segmented
	label={t('option.hands')}
	choices={HAND_CHOICES}
	current={options.hands}
	onpick={(hands) => onchange({ hands })}
/>
<span class="label spaced" aria-hidden="true">{t('option.decideSec')}</span>
<Segmented
	label={t('option.decideSec')}
	choices={DECIDE_CHOICES}
	current={options.decideSec}
	name={(seconds) => kit('kit.seconds', { seconds })}
	onpick={(decideSec) => onchange({ decideSec })}
/>
<Switch
	title={t('option.doubleLast')}
	on={options.doubleLast}
	onpick={(doubleLast) => onchange({ doubleLast })}
/>

<style>
	/* The production client's form, in the theme's type and spacing: each label over what it names,
	   and a step more between one option and the next. */
	.label {
		font: var(--ui-text-label);
	}

	.spaced {
		margin-top: var(--ui-space-3);
	}

	.label + :global(.segmented) {
		margin-top: var(--ui-space-1);
	}
</style>
