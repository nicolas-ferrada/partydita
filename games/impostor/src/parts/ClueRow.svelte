<script lang="ts">
	// A player as the clues and the discussion list them, as the production client's rows: their
	// avatar and name, their clues this round in a line under it, a missed turn as "no clue", and in
	// the discussion how many point at them. Highlighted in pink where it stands out: whose turn it is,
	// or whom the player points at. A button where the player can point at them.
	import { Icon, PlayerRow } from '@partydita/game-kit';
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
		/** How many point at them, in the discussion. */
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
			<span class="chip" aria-hidden="true">
				<Icon icon={ICONS.search} size={16} />
				{said}
			</span>
		{/if}
	{/snippet}
</PlayerRow>

<style>
	.clue {
		font-size: 15px;
		line-height: 1.33;
	}

	/* Quieter than a clue, in the theme's muted, which reads on a panel: white at 50%, as the
	   production client draws it, or at 60%, comes short of 4.5:1 there. */
	.missed {
		color: var(--ui-muted);
		font-style: italic;
	}

	/* A compact chip, as Material draws one. */
	.chip {
		display: inline-flex;
		flex: none;
		align-items: center;
		gap: 4px;
		height: 28px;
		padding: 0 8px 0 6px;
		border: 1px solid var(--ui-raised);
		border-radius: 8px;
		color: var(--ui-text);
		font-weight: 500;
		white-space: nowrap;
	}
</style>
