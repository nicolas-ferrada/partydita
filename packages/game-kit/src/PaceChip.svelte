<script lang="ts">
	// The pace of a game as its lobby's chip: quick, normal and long, each with about how long it
	// plays, the one the room's options match held, and "Custom" once the host changed an option a
	// pace sets (pace.ts). For everyone else, the same chip to read. A press on the held pace asks for
	// it again, so that a pick still on its way never wins over it. Where whoever leads the lobby
	// can't change it either, as in a public room, the chip shows a lock, and a press says why.
	import { ICONS } from './icons';
	import OptionChip from './OptionChip.svelte';
	import { PACES, paceSummary, type Pace } from './pace';
	import type { KitTranslate } from './texts';

	let {
		kit,
		minutes,
		current,
		onpick,
		locked,
	}: {
		kit: KitTranslate;
		/** About how long each pace plays, in minutes. */
		minutes: Readonly<Record<Pace, number>>;
		/**
		 * The pace the room's options match, null when they match none, and undefined while the room
		 * holds none of the game's options, as before it's picked.
		 */
		current: Pace | null | undefined;
		/** The host's press on a pace; without it, the chip is there to read. */
		onpick?: ((pace: Pace) => void) | undefined;
		/** Why whoever leads the lobby can't change it either, where they can't: the chip shows a lock. */
		locked?: string | undefined;
	} = $props();

	const said = (pace: Pace): string => paceSummary(kit, { pace, minutes: minutes[pace] });
</script>

<OptionChip
	icon={ICONS.schedule}
	label={kit('kit.pace')}
	value={current === undefined ? '' : current === null ? paceSummary(kit, null) : said(current)}
	choices={PACES}
	current={current ?? undefined}
	name={said}
	{onpick}
	{locked}
/>
