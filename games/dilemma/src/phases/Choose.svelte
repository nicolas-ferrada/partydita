<script lang="ts">
	// The pick, as the production client lays it out in the place it fills: the question, unless the
	// place is tight; to one who plays, how a match scores, then, once they picked, that they can
	// change; to one who watches, first, that they play from the next dilemma, on a panel, or in a
	// muted line where the place is tight; the two halves under them, taking the rest of the height;
	// and who has picked, with their faces, never what.
	// A press on a half picks it, as do the page's keys by its place (pick.ts) and a controller's A,
	// and the side already the player's sends nothing. The pick shows at once, until the room says
	// otherwise: one it refused or didn't answer shows the one it holds, as a newer private view does,
	// which brings it back after a reconnection too. The player changes it until the pick closes.
	// Someone in the audience picks as its seat, each pick a vote, which shows as the screen keeps it.
	// One who watches can't press a half, and their halves fade. As a new dilemma comes, the half in the
	// place of the one that last had the focus takes it. On a stream page, which has no private view,
	// no half shows as their pick: once the room says they picked, which everyone sees, "Picked" says
	// so beside "Hidden on stream", under the halves, as the production client covers it.
	import {
		DoneRow,
		HiddenOnStream,
		Icon,
		ICONS,
		Panel,
		type ChoiceTap,
		type PlaceFocus,
	} from '@partydita/game-kit';
	import { DILEMMA_POINTS, type DilemmaPhaseViews, type DilemmaSide } from '@partydita/protocol';
	import type { AskNote } from '../asks';
	import { halfLabel } from '../duel';
	import type { DuelLayout } from '../layout';
	import Duel from '../parts/Duel.svelte';
	import Option from '../parts/Option.svelte';
	import Question from '../parts/Question.svelte';
	import { pickKeys, pickLook, pickOf, shownPick } from '../pick';
	import type { Play } from '../play';
	import type { Screen } from '../screen';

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

	const pickedOnStream = $derived(
		screen.onStream && !screen.watching && view.picked.includes(screen.you),
	);

	const yours = $derived(play.t('choose.yourPick'));
	const labelOf = (side: DilemmaSide): string => {
		const text = view.dilemma.options[side];
		return shown === side && !screen.watching
			? halfLabel(play.kit, side, text, yours)
			: halfLabel(play.kit, side, text);
	};
</script>

<div class="phase" {@attach pickKeys(pick, () => !screen.watching)} {@attach focus.restore}>
	{#if !layout.tight}
		<Question text={play.t('question')} {layout} />
	{/if}
	{#if screen.watching}
		{#if layout.tight}
			<p class="watching muted">{play.t('watching')}</p>
		{:else}
			<div class="watching">
				<Panel><p class="said">{play.t('watching')}</p></Panel>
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
	{#if pickedOnStream}
		<p class="done-on-stream" role="status">
			<Icon icon={ICONS.checkCircle} size={18} />
			<span>{play.t('choose.done')}</span>
			<span class="cover"><HiddenOnStream kit={play.kit} compact /></span>
		</p>
	{/if}
	<div class="picked">
		<DoneRow
			players={view.players}
			done={view.picked}
			seatOf={play.seatOf}
			words={(count) => play.t('choose.picked', count)}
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

	.muted {
		color: rgb(255 255 255 / 70%);
	}

	.hint {
		flex: none;
		margin-bottom: 10px;
		text-align: center;
	}

	.watching {
		flex: none;
		margin-bottom: 10px;
		text-align: center;
	}

	.said {
		font-weight: 700;
	}

	p.watching {
		margin-bottom: 4px;
	}

	/* The check, "Picked", and 10 px after it, "Hidden on stream", centered 10 px under the halves,
	   as the production client lays it out, wrapping on a narrow column. */
	.done-on-stream {
		display: flex;
		flex: none;
		flex-wrap: wrap;
		align-items: center;
		justify-content: center;
		gap: 4px 6px;
		margin-top: 10px;
		font-weight: 700;
	}

	.cover {
		display: flex;
		margin-left: 4px;
	}

	.picked {
		flex: none;
		margin-top: 10px;
	}
</style>
