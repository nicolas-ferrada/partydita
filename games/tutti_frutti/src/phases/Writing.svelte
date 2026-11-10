<script lang="ts">
	// The round's writing, and as someone calls STOP!, its close, as the production client's. The
	// round's letter shows alone until typing opens; then the player's sheet, a field for each of the
	// round's categories in their order, each marked as the letter check tells it, and STOP!'s bar at
	// the frame's foot, with how many are filled. What the player writes goes to the server as the
	// sheet says (`sheet.ts`). As the writing closes, or its time runs out, the fields lock and let
	// go of the focus, and a banner says who called STOP!, or the time, and how the last save went.
	//
	// While the player writes, the screen needs its height, and with the phone's keyboard open, the
	// field and STOP!'s bar stay in what it leaves, as the game's root follows it. Enter goes to the
	// next empty field, Ctrl or Cmd with Enter calls STOP!, and Tab reaches it after the fields. With
	// a field focused, Back (Escape, a controller's B) leaves the field first. One who watches is told
	// they'll play from the next round. On a stream page, which never has the player's answers nor
	// sends any, each field is covered (`CoveredAnswer.svelte`), as the production client covers it:
	// no STOP! bar, whose count is of their answers, and no line of how their last save went; the
	// sheet locks as the room closes the writing or its time runs out on the server's clock.
	//
	// Someone in the audience writes its seat's sheet, each save of theirs their vote, in a round the
	// seat plays, as a player writes theirs, with what plays of it at the foot in place of STOP!,
	// which the audience never calls. The room keeps no view of it, so the device keeps it for the
	// round, which a reload brings back.
	import { leaveOnBack, Panel, serverNow } from '@partydita/game-kit';
	import {
		tuttiFruttiCallBasta,
		tuttiFruttiSaveAnswers,
		type TuttiFruttiPhaseViews,
	} from '@partydita/protocol';
	import { untrack, type Snippet } from 'svelte';
	import { fromStore } from 'svelte/store';
	import { bastaOf, filledOf, nextEmpty } from '../fields';
	import type { KeptSheets } from '../keptSheet';
	import Answer from '../parts/Answer.svelte';
	import AudienceHelp from '../parts/AudienceHelp.svelte';
	import BastaBar from '../parts/BastaBar.svelte';
	import Closing from '../parts/Closing.svelte';
	import CoveredAnswer from '../parts/CoveredAnswer.svelte';
	import LetterIntro from '../parts/LetterIntro.svelte';
	import type { Play } from '../play';
	import type { Screen } from '../screen';
	import { createSheet } from '../sheet';

	let {
		view,
		closing,
		screen,
		play,
		kept,
		sending,
		note,
		onwaiting,
	}: {
		view: TuttiFruttiPhaseViews['writing'] | TuttiFruttiPhaseViews['closing'];
		/** Someone called STOP!: the writing is closing. */
		closing: boolean;
		screen: Screen;
		play: Play;
		/** The audience's sheet, as the device keeps it. */
		kept: KeptSheets;
		/** The player's STOP! is on its way. */
		sending: boolean;
		/** What the room said of the player's last ask. */
		note: Snippet;
		/**
		 * Whether the sheet still waits on the player, each time that changes: while they write, until
		 * every field is filled or it locks. Where the last seconds' ticks play.
		 */
		onwaiting?: (waits: boolean) => void;
	} = $props();

	const sheet = untrack(() =>
		createSheet({
			save: (round, answers) => play.act(tuttiFruttiSaveAnswers(round, answers)),
			basta: (round, answers) =>
				play.send('basta', tuttiFruttiCallBasta(round, answers), { atStep: false }),
			clock: play.clock,
			timers: play.timers,
		}),
	);
	const written = fromStore(sheet);
	$effect(() => () => sheet.stop());

	const ids = $derived(view.categories.map(({ id }) => id));

	// The sheet only ever follows the player's own: a stream page's would send the streamer's answers
	// with none in it.
	const writes = $derived(!screen.watching && !screen.onStream);
	const covered = $derived(!screen.watching && screen.onStream);

	// In the audience, what the device kept of the round's sheet, which no private view says.
	const keptNow = $derived(writes && screen.inAudience ? kept.of(view) : null);

	$effect(() => {
		if (!writes) return;
		sheet.see({
			round: view.round,
			categories: ids,
			open: !closing,
			writeEndsAt: view.writeEndsAt,
			live: screen.live,
			saved: screen.answers,
			kept: keptNow,
		});
	});

	// Until the sheet sees the round, what the server has of it, or the device kept.
	const mine = $derived(written.current.round === view.round ? written.current : null);
	const texts = $derived(mine?.texts ?? screen.answers ?? keptNow ?? {});

	// In the audience, the device keeps the sheet as it's written, every change, so that a reload
	// finds it all, whatever went out.
	$effect(() => {
		if (writes && screen.inAudience && mine !== null) kept.keep(view, mine.texts);
	});

	const now = serverNow({ now: () => play.clock.now() });
	const timeUp = $derived(now.now !== null && now.now >= view.writeEndsAt);
	const locked = $derived(closing || (covered ? timeUp : mine?.locked === true));
	const intro = $derived(!locked && now.now !== null && now.now < view.inputOpensAt);

	const filled = $derived(
		filledOf(
			ids.map((id) => texts[id] ?? ''),
			view.letter,
			view.articles,
		),
	);
	const say = $derived(bastaOf(view.options.bastaMode, filled, ids.length));
	// The audience never calls STOP!.
	const ready = $derived(say.kind === 'ready' && screen.live && !sending && !screen.inAudience);

	const bar = $derived(writes && !intro && !locked);

	const waits = $derived(writes && !locked && filled < ids.length);
	$effect(() => onwaiting?.(waits));

	// The fields, by category id, while they're on the page.
	const inputs: Record<string, HTMLInputElement | undefined> = $state({});
	let list: HTMLElement | undefined = $state();

	const basta = (): void => {
		if (ready) sheet.basta();
	};

	const onenter = (id: string, event: KeyboardEvent): void => {
		if (event.ctrlKey || event.metaKey) return basta();
		const next = nextEmpty(ids, texts, id);
		if (next === null) inputs[id]?.blur();
		else inputs[next]?.focus();
	};

	const leaveField = (): void => {
		const focused = list?.ownerDocument.activeElement;
		if (focused instanceof HTMLElement && list?.contains(focused)) focused.blur();
	};

	// The banner over the locked sheet comes into sight wherever the sheet was scrolled to.
	const show = (node: HTMLElement): void => node.scrollIntoView({ block: 'nearest' });

	// The fields let go of the focus as they lock, so that the phone's keyboard closes.
	$effect(() => {
		if (locked) untrack(leaveField);
	});

	// Where a mouse and a keyboard are at hand, the first empty field is ready to type in as typing
	// opens. A phone's keyboard opens only on a tap of the player's own.
	$effect(() => {
		if (!bar || !list) return;
		untrack(() => {
			const first = ids.find((id) => (texts[id] ?? '') === '') ?? ids[0];
			const field = first === undefined ? undefined : inputs[first];
			if (field?.ownerDocument.defaultView?.matchMedia('(pointer: fine)').matches) field.focus();
		});
	});

	// The screen needs its height while the player writes, until the sheet locks.
	$effect(() => {
		if (!writes || locked) return undefined;
		return play.claimHeight();
	});

	$effect(() => (bar ? play.pinFoot(foot) : undefined));
</script>

{#snippet foot()}
	{#if screen.inAudience}
		<AudienceHelp text={play.t('audience.help')} {note} />
	{:else}
		<BastaBar
			{filled}
			total={ids.length}
			{say}
			disabled={!screen.live || sending}
			{play}
			onbasta={basta}
			{note}
		/>
	{/if}
{/snippet}

{#if screen.watching}
	<Panel><p class="watching">{play.t('watching')}</p></Panel>
	{@render note()}
{:else if intro}
	<LetterIntro letter={view.letter} intro={play.t('writing.letterIs')} />
{:else}
	{#if locked}
		<div class="closing" {@attach show}>
			<Closing
				round={view.round}
				by={view.bastaBy === null ? null : play.nameOf(view.bastaBy)}
				delivery={covered ? null : (mine?.delivery ?? 'sending')}
				{play}
				onretry={() => sheet.retry()}
			/>
		</div>
	{/if}
	<ol
		class="sheet"
		bind:this={list}
		onfocusout={() => sheet.leave()}
		{@attach leaveOnBack(play.claimBack)}
	>
		{#each view.categories as category, at (category.id)}
			<li>
				{#if covered}
					<CoveredAnswer {category} {play} />
				{:else}
					<Answer
						{category}
						text={texts[category.id] ?? ''}
						letter={view.letter}
						articles={view.articles}
						{locked}
						last={at === view.categories.length - 1}
						{play}
						oninput={(text) => sheet.type(category.id, text)}
						onenter={(event) => onenter(category.id, event)}
						bind:input={inputs[category.id]}
					/>
				{/if}
			</li>
		{/each}
	</ol>
	{#if !bar}
		{@render note()}
	{/if}
{/if}

<style>
	.watching {
		margin: 0;
		font-weight: 700;
		text-align: center;
	}

	/* No wider than the production client's column, centered in a wider one. */
	.closing,
	.sheet {
		box-sizing: border-box;
		max-width: var(--kit-piece);
		margin-inline: auto;
	}

	.closing {
		padding-bottom: 8px;
	}

	.sheet {
		display: flex;
		flex-direction: column;
		gap: 10px;
		margin-block: 0;
		padding: 4px 0 0;
		list-style: none;
	}

	/* A field taken into view keeps its line under it in view too. */
	.sheet :global(input) {
		scroll-margin-bottom: 28px;
	}
</style>
