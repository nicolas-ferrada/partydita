<script lang="ts">
	// A turn whose work is words, the writing's phrase or a description: what the phase shows over
	// them, what to write, the field, which holds a text's longest, "Listo", or Enter, and what's
	// said of it, what the phase offers under them, who's done, and what the room said. On a phone,
	// "Listo" sits beside the field where something shows over them, which takes the height, and turned
	// sideways, always, with what shows over them beside it all. The words go as `work.ts` says. While the phone's keyboard is open, the field and "Listo" sit right above it.
	// B or Escape first leaves the field. Once the time ran out, the field takes nothing more.
	import { followKeyboard, leaveOnBack, TextField } from '@partydita/game-kit';
	import { DOODLE_TEXT, type DoodleTurnView } from '@partydita/protocol';
	import { untrack, type Snippet } from 'svelte';
	import { fromStore } from 'svelte/store';
	import type { Play } from '../play';
	import type { Screen } from '../screen';
	import { cleanText, textReady } from '../text';
	import { deliverableOf, mayDeliver, turnWorkOf } from '../turnWork';
	import Deliver from './Deliver.svelte';
	import Progress from './Progress.svelte';

	let {
		view,
		screen,
		play,
		sending,
		help,
		hint,
		above,
		below,
		note,
	}: {
		view: DoodleTurnView;
		screen: Screen;
		play: Play;
		/** The work is on its way. */
		sending: boolean;
		/** What to write, the field's label. */
		help: string;
		/** What the field shows while empty. */
		hint: string;
		/** What the phase shows over the field, as the drawing to describe. */
		above?: Snippet;
		/** What the phase offers under it, given the way to put words in the field. */
		below?: Snippet<[(text: string) => void]>;
		/** What the room said, drawn where it shows. */
		note: Snippet;
	} = $props();

	const id = $props.id();

	const work = untrack(() => turnWorkOf(play, 'text'));
	const done = fromStore(work);
	$effect(() => () => work.stop());
	$effect(() => {
		work.see({
			turn: view.turn,
			endsAt: view.endsAt,
			live: screen.live,
			works: screen.own !== null,
		});
	});

	let text = $state('');
	const ended = $derived(done.current.ended);
	const deliverable = $derived(
		deliverableOf({
			wire: cleanText(text),
			ready: textReady(text),
			delivered: done.current.delivered,
			isIn: view.delivered.includes(screen.you),
		}),
	);
	const may = $derived(mayDeliver({ deliverable, live: screen.live, sending, ended }));

	const type = (typed: string): void => {
		if (ended) return;
		text = typed;
		work.change(cleanText(typed));
	};

	const deliver = (): void => {
		if (!may) return;
		play.sound.play('tap');
		work.deliver();
	};
</script>

<div class={{ turn: true, shows: above !== undefined }}>
	{#if above}
		<div class="above">{@render above()}</div>
	{/if}
	<label class="help" for="{id}-text">{help}</label>
	<!-- Followed as the keyboard opens, and styled to dock, never moved: the field keeps the focus,
	     and the keyboard stays open. -->
	<div class={{ entry: true, beside: above !== undefined }} {@attach followKeyboard}>
		<div class="field" {@attach leaveOnBack(play.claimBack)}>
			<TextField
				id="{id}-text"
				value={text}
				max={DOODLE_TEXT.max}
				{hint}
				disabled={ended}
				capitalize="sentences"
				enterkey="done"
				oninput={type}
				onenter={deliver}
			/>
		</div>
		<Deliver {play} isIn={deliverable.isIn} {ended} disabled={!may} ondeliver={deliver} />
		{@render note()}
	</div>
	{@render below?.(type)}
	<Progress {view} {play} />
</div>

<style>
	.turn {
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-2);
		width: 100%;
		max-width: var(--kit-piece);
		margin-inline: auto;
	}

	/* What to write, named the field's label. */
	.help {
		color: var(--ui-text);
		font: var(--ui-text-small);
	}

	.entry {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-2);
		/* Scrolled into view with the room it needs above the keyboard. */
		scroll-margin-bottom: calc(var(--keyboard, 0px) + var(--ui-space-2));
	}

	/* On a phone, under what the phase shows: the field and "Listo" in a row, and what's said of them
	   under it, across. */
	:global(html:not([data-layout='computer'])) .entry.beside {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		align-items: center;
		gap: var(--ui-space-1) var(--ui-space-2);
	}

	:global(html:not([data-layout='computer'])) .beside > :global(.deliver) {
		display: contents;
	}

	:global(html:not([data-layout='computer'])) .beside > :global(:not(.field, .deliver)),
	:global(html:not([data-layout='computer'])) .beside > :global(.deliver > .said) {
		grid-column: 1 / -1;
	}

	/* With the phone's keyboard open over the page's foot, they sit right above it, as wide as the
	   screen, on the sheet's tone. */
	.entry:global([data-keyboard]) {
		position: fixed;
		z-index: 1;
		right: 0;
		bottom: var(--keyboard);
		left: 0;
		margin: 0;
		padding: var(--ui-space-2) calc(var(--ui-space-3) + env(safe-area-inset-right))
			var(--ui-space-2) calc(var(--ui-space-3) + env(safe-area-inset-left));
		border-radius: var(--ui-radius-sheet) var(--ui-radius-sheet) 0 0;
		background: var(--ui-sheet);
		box-shadow: var(--ui-lift-sheet);
	}

	/* On a phone turned sideways, whose height is short: the field and "Listo" in a row, and what the
	   phase shows at the left of it all. */
	:global(html[data-sideways]) .entry {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		align-items: center;
		gap: var(--ui-space-1) var(--ui-space-2);
	}

	:global(html[data-sideways]) .entry > :global(.deliver) {
		display: contents;
	}

	:global(html[data-sideways]) .entry > :global(:not(.field, .deliver)),
	:global(html[data-sideways]) .entry > :global(.deliver > .said) {
		grid-column: 1 / -1;
	}

	:global(html[data-sideways]) .shows {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr);
		grid-template-rows: auto auto 1fr;
		gap: var(--ui-space-2) var(--ui-space-4);
		max-width: none;
	}

	:global(html[data-sideways]) .shows > :global(:not(.above)) {
		grid-column: 2;
	}

	:global(html[data-sideways]) .above {
		grid-area: 1 / 1 / -1;
	}
</style>
