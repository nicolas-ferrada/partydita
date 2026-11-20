<script lang="ts">
	// The Zapping's options past its lobby's chips, as the production client's lobby holds them:
	// whether the last round counts double. It shows what the room holds, and a press asks the room
	// for a change.
	import { Switch, type GameTranslate } from '@partydita/game-kit';
	import type { ShuffleOptions } from '@partydita/protocol';
	import type { en } from '../texts/en';

	let {
		t,
		options,
		onchange,
	}: {
		t: GameTranslate<typeof en>;
		/** As the room holds them. */
		options: ShuffleOptions;
		/** Asks for these options changed. */
		onchange: (change: Partial<ShuffleOptions>) => void;
	} = $props();
</script>

<Switch
	title={t('option.doubleLast')}
	on={options.doubleLast}
	onpick={(doubleLast) => onchange({ doubleLast })}
/>
