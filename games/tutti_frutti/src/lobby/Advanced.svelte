<script lang="ts">
	// Tutti Frutti's advanced options, as the production client's lobby holds them and nothing else:
	// where the categories come from, and how many, other ones every round when they're random, or
	// the ones picked; the rounds, the letters, the writing's time, who may call STOP!, whether a
	// careless STOP! costs the round, the bonus for an answer nobody else gave, and the timers. Each
	// shows what the room holds, and a press asks the room for a change.
	import {
		Segmented,
		Stepper,
		Switch,
		type GameTranslate,
		type KitTranslate,
	} from '@partydita/game-kit';
	import type { TuttiFruttiOptions } from '@partydita/protocol';
	import type { en } from '../texts/en';
	import {
		BASTA_CHOICES,
		BASTA_NAMES,
		COUNT_CHOICES,
		LETTER_CHOICES,
		LETTER_NAMES,
		MODE_CHOICES,
		MODE_NAMES,
		ROUND_CHOICES,
		SCALE_CHOICES,
		SCALE_NAMES,
		WRITE_CHOICES,
	} from './choices';
	import type { Edit } from './options';
	import Picker from './Picker.svelte';

	let {
		t,
		kit,
		options,
		onedit,
	}: {
		t: GameTranslate<typeof en>;
		kit: KitTranslate;
		options: TuttiFruttiOptions;
		onedit: (edit: Edit) => void;
	} = $props();

	const set = (change: Partial<TuttiFruttiOptions>): void =>
		onedit({ kind: 'set', options: change });

	const letters = $derived(LETTER_CHOICES.find((choice) => choice === options.letters));
</script>

<span class="label" aria-hidden="true">{t('option.categories')}</span>
<Segmented
	label={t('option.categories')}
	choices={MODE_CHOICES}
	current={options.categoryMode}
	name={(mode) => t(MODE_NAMES[mode])}
	tight
	onpick={(mode) => onedit({ kind: 'mode', mode })}
/>
{#if options.categoryMode !== 'chosen'}
	<Stepper
		label={t('option.count')}
		values={COUNT_CHOICES}
		current={options.categoryCount}
		name={String}
		less={kit('kit.less')}
		more={kit('kit.more')}
		onpick={(categoryCount) => set({ categoryCount })}
	/>
{/if}
{#if options.categoryMode === 'random'}
	<Switch
		title={t('option.changeEachRound')}
		on={options.changeEachRound}
		onpick={(changeEachRound) => set({ changeEachRound })}
	/>
{/if}
{#if options.categoryMode === 'chosen'}
	<Picker {t} {options} {onedit} />
{/if}
<Stepper
	label={t('option.rounds')}
	values={ROUND_CHOICES}
	current={options.rounds}
	name={String}
	less={kit('kit.less')}
	more={kit('kit.more')}
	onpick={(rounds) => set({ rounds })}
/>
<span class="label" aria-hidden="true">{t('option.letters')}</span>
<Segmented
	label={t('option.letters')}
	choices={LETTER_CHOICES}
	current={letters}
	name={(choice) => t(LETTER_NAMES[choice])}
	onpick={(choice) => set({ letters: choice })}
/>
<span class="label spaced" aria-hidden="true">{t('option.writeTime')}</span>
<Segmented
	label={t('option.writeTime')}
	choices={WRITE_CHOICES}
	current={options.writeSec}
	name={(seconds) => t('option.seconds', { seconds })}
	onpick={(writeSec) => set({ writeSec })}
/>
<span class="label spaced" aria-hidden="true">{t('option.basta')}</span>
<Segmented
	label={t('option.basta')}
	choices={BASTA_CHOICES}
	current={options.bastaMode}
	name={(mode) => t(BASTA_NAMES[mode])}
	onpick={(bastaMode) => set({ bastaMode })}
/>
<Switch
	title={t('option.responsibleBasta')}
	subtitle={t('option.responsibleBastaHint')}
	on={options.responsibleBasta}
	onpick={(responsibleBasta) => set({ responsibleBasta })}
/>
<Switch
	title={t('option.bonus')}
	subtitle={t('option.bonusHint')}
	on={options.bonus}
	onpick={(bonus) => set({ bonus })}
/>
<span class="label" aria-hidden="true">{t('option.timers')}</span>
<Segmented
	label={t('option.timers')}
	choices={SCALE_CHOICES}
	current={options.timeScale}
	name={(scale) => {
		const key = SCALE_NAMES[scale];
		return key === undefined ? String(scale) : t(key);
	}}
	onpick={(timeScale) => set({ timeScale })}
/>

<style>
	/* As the pace's name over its choice. */
	.label {
		flex: none;
		font: var(--ui-text-label);
	}

	.spaced {
		margin-top: var(--ui-space-3);
	}

	.label + :global(.segmented) {
		margin-top: var(--ui-space-2);
	}
</style>
