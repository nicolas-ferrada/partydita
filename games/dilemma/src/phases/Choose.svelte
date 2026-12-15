<script lang="ts">
	// The pick, as the production client lays it out in the place it fills, under the header that asks
	// the question: to one who plays, how a match scores, then, once they picked, that they can
	// change, unless the place is tight; to one who watches, first, that they play from the next
	// dilemma, as a round of a match only that they watch, on a card, or in a quieter line where the
	// place is tight; the two halves under them, taking the rest of the height; and who has picked,
	// with their faces, never what, in the table's row, which on a computer draws first, under the
	// header, with everyone's points, and how a match scores goes under the halves.
	// A press on a half picks it, as do the page's keys by its place (pick.ts) and a controller's A,
	// and the side already the player's sends nothing. The pick shows at once, until the room says
	// otherwise: one it refused or didn't answer shows the one it holds, as a newer private view does,
	// which brings it back after a reconnection too. The player changes it until the pick closes.
	// Someone in the audience picks as its seat, each pick a vote, which shows as the screen keeps it.
	// One who watches can't press a half, and their halves fade. As a new dilemma comes, the half in
	// the place of the one that last had the focus takes it.
	import {
		Panel,
		TableRow,
		watchingLineOf,
		type ChoiceTap,
		type PlaceFocus,
	} from '@partydita/game-kit';
	import { DILEMMA_POINTS, type DilemmaPhaseViews, type DilemmaSide } from '@partydita/protocol';
	import type { AskNote } from '../asks';
	import { halfLabel } from '../duel';
	import type { DuelLayout } from '../layout';
	import Duel from '../parts/Duel.svelte';
	import Option from '../parts/Option.svelte';
	import { pickKeys, pickLook, pickOf, shownPick } from '../pick';
	import type { Play } from '../play';
	import type { Screen } from '../screen';
	import { chooseTable } from '../table';

	let {
		view,
		play,
		screen,
		layout,
		said,
		heard,
		focus,
		onshown,
	}: {
		view: DilemmaPhaseViews['choose'];
		play: Play;
		screen: Screen;
		layout: DuelLayout;
		/** What the room said of the player's last action that didn't go through. */
		said: AskNote | undefined;
		/** The player's private view as it came, to tell a newer one. */
		heard: unknown;
		/** The half that had the focus, which the next dilemma's in its place takes. */
		focus: PlaceFocus;
		/**
		 * The side shown as the player's, or null, each time that changes. Where the pick's last
		 * seconds tick until they picked.
		 */
		onshown?: (side: DilemmaSide | null) => void;
	} = $props();

	// Raw, so that the private view it holds stays the one that came, to tell a newer one by.
	let tapped = $state.raw<ChoiceTap<DilemmaSide> | null>(null);
	// In the audience, the vote the screen keeps, since no view says it.
	const shown = $derived(
		screen.inAudience
			? play.votedOn(view.index)
			: shownPick(tapped, { index: view.index, heard, said, server: screen.pick }),
	);
	$effect(() => onshown?.(shown));

	const pick = (side: DilemmaSide): void => {
		const action = pickOf(view, side, { shown, open: !screen.watching && screen.live });
		if (action === null) return;
		if (screen.inAudience) {
			play.vote({ index: view.index, choice: side }, action);
			return;
		}
		tapped = { choice: side, question: view.index, heard };
		play.send('pick', action);
	};

	const watchingLine = $derived(watchingLineOf(screen, play.t('watching'), play.kit));
	const yours = $derived(play.t('choose.yourPick'));
	const table = $derived(chooseTable(view, { seatOf: play.seatOf, you: play.you }));
	const labelOf = (side: DilemmaSide): string => {
		const text = view.dilemma.options[side];
		return shown === side && !screen.watching
			? halfLabel(play.kit, side, text, yours)
			: halfLabel(play.kit, side, text);
	};
</script>

<div class="phase" {@attach pickKeys(pick, () => !screen.watching)} {@attach focus.restore}>
	{#if screen.watching}
		{#if layout.tight}
			<p class="watching muted">{watchingLine}</p>
		{:else}
			<div class="watching">
				<Panel><p class="said">{watchingLine}</p></Panel>
			</div>
		{/if}
	{:else if !layout.tight}
		<p class="hint muted">
			{shown === null
				? play.t('choose.score', { points: DILEMMA_POINTS.match })
				: play.t('choose.change')}
		</p>
	{/if}
	<Duel sideBySide={layout.sideBySide} or={play.t('or')}>
		{#snippet half(side: DilemmaSide, compact: boolean)}
			<Option
				{side}
				text={view.dilemma.options[side]}
				look={pickLook(side, shown, screen.watching)}
				{compact}
				sideBySide={layout.sideBySide}
				label={labelOf(side)}
				{yours}
				onpick={screen.watching ? undefined : () => pick(side)}
				waiting={!screen.live}
			/>
		{/snippet}
	</Duel>
	<div class="picked">
		<TableRow
			kit={play.kit}
			chips={table.chips}
			words={play.t('choose.picked', table.count)}
			points={(count) => play.t('points', { count })}
			marks={{ done: play.t('table.picked') }}
		/>
	</div>
</div>

<style>
	/* The phase's whole height, which the halves take what's left of. */
	.phase {
		display: flex;
		flex: 1;
		flex-direction: column;
		min-height: 0;
	}

	p {
		margin: 0;
	}

	/* High on the sky, where the quieter words read whatever the bubbles behind them. */
	.muted {
		color: var(--ui-muted);
		font: var(--ui-text-small);
	}

	/* Over the halves, as far from them as the ring's room makes 10 px. */
	.hint,
	.watching {
		flex: none;
		margin-bottom: var(--ui-space-1);
		text-align: center;
	}

	.said {
		font: var(--ui-text-subheading);
	}

	.picked {
		flex: none;
		margin-top: var(--ui-space-1);
	}

	/* On a computer, the table's row draws first, under the header, and how a match scores goes under
	   the halves, as far from them as the ring's room makes 10 px. */
	:global(html[data-layout='computer']) .picked {
		order: -1;
		margin: 0 0 var(--ui-space-2);
	}

	:global(html[data-layout='computer']) .hint {
		order: 1;
		margin: var(--ui-space-1) 0 0;
	}
</style>
