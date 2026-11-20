<script lang="ts">
	// The sound menu, from the game's speaker: a sheet over the game, its title and its round Close,
	// holding the volume's levels, off included, as the settings' radio group of rows, the picked one
	// with its check, which a finger, a mouse, the keyboard (Tab, the arrows, Space) and a gamepad's
	// d-pad and A all pick from. Close, a tap outside, Escape and B close it. It opens with the focus
	// on the current level, and gives it back to the speaker, as a sheet does.
	import { ChoiceRows, Sheet, type I18n } from '@partydita/ui';
	import { VOLUME_NAMES, VOLUMES } from './volume';
	import type { VolumeSetting } from './volumeSetting.svelte';

	let {
		i18n,
		volume,
		onClose,
	}: {
		i18n: I18n;
		volume: VolumeSetting;
		onClose: () => void;
	} = $props();

	// Before the sheet takes the focus on itself, which it leaves where what it holds put it.
	const focusPicked = (levels: HTMLElement): void => {
		levels.querySelector<HTMLInputElement>('input:checked')?.focus({ preventScroll: true });
	};
</script>

<Sheet title={i18n.t('sound.title')} close={i18n.t('sound.close')} {onClose}>
	<div {@attach focusPicked}>
		<ChoiceRows
			choices={VOLUMES}
			current={volume.current}
			name={(level) => i18n.t(VOLUME_NAMES[level])}
			label={i18n.t('sound.title')}
			onchange={(level) => volume.set(level)}
		/>
	</div>
</Sheet>
