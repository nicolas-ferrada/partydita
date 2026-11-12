<script lang="ts">
	// A player as the discussion lists them, as the production client's rows: their avatar and name,
	// their clues this round in a line under it, a missed turn as "no clue", and how many point at
	// them, as a chip at its end. A button where the player can point at them, ringed as anything
	// picked while the player points at them.
	import { CompactChip, PlayerRow } from '@partydita/game-kit';
	import type { ImpostorView } from '@partydita/protocol';
	import { ICONS } from '../icons';
	import type { Play } from '../play';
	import { cluesOf, cluesLine } from '../words';

	let {
		id,
		view,
		play,
		highlight = false,
		suspicions = 0,
		onpick,
		disabled = false,
	}: {
		id: string;
		view: Pick<ImpostorView, 'clues'>;
		play: Play;
		highlight?: boolean;
		/** How many point at them. */
		suspicions?: number;
		onpick?: () => void;
		disabled?: boolean;
	} = $props();

	const clues = $derived(cluesOf(view, id));
	const said = $derived(
		suspicions === 0
			? ''
			: suspicions === 1
				? play.t('discussion.suspicion')
				: play.t('discussion.suspicions', { count: suspicions }),
	);
	const label = $derived(
		[play.labelOf(id), cluesLine(view, id, play.t('noClue')), said]
			.filter((part) => part !== '')
			.join(', '),
	);
</script>

<PlayerRow
	seat={play.seatOf(id)}
	name={play.labelOf(id)}
	{highlight}
	{...onpick ? { onpick, pressed: highlight, disabled } : {}}
	{label}
>
	{#snippet details()}
		{#each clues as clue, i (i)}
			<span class={{ clue: true, missed: clue === null }} aria-hidden="true">
				{clue ?? play.t('noClue')}
			</span>
		{/each}
	{/snippet}
	{#snippet end()}
		{#if suspicions > 0}
			<span class="chip" aria-hidden="true"><CompactChip icon={ICONS.search} label={said} /></span>
		{/if}
	{/snippet}
</PlayerRow>

<style>
	.clue {
		color: var(--ui-muted);
		font: var(--ui-text-small);
	}

	.missed {
		font-style: italic;
	}

	/* The chip keeps its whole words, the name giving way first. */
	.chip {
		display: inline-flex;
		flex: none;
	}
</style>
