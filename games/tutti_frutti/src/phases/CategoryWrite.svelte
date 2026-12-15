<script lang="ts">
	// Before round 1, where each player writes a category for everyone to play, as the production
	// client's: what to write, the field, which holds a category's longest name, and "Done", which
	// turns "Change" once the category is in, with what the player wrote under it, in a place kept
	// unseen from the start, so that nothing moves as it comes, and how many are done, with their
	// faces, in the table's row. Enter sends it too. Only who's done shows: nobody learns whose was
	// whose until the end. On a computer, the table's row comes first, under the header, for
	// everyone, and the field and "Done" lie side by side, as wide as the phase.
	// A refused category gives the field the focus back, its words selected to fix, with why under
	// it; the field, "Done" and what the room said stay in sight while the phone's keyboard is open.
	// After the room opens again, an empty field takes back what the player wrote. B or Escape first
	// leaves the field. One who watches is told they'll play from the next round, as a round of a
	// match only that they watch, and someone in the audience that it writes no category.
	import {
		AudienceWait,
		followKeyboard,
		GameButton,
		leaveOnBack,
		Panel,
		TextField,
		watchingLineOf,
	} from '@partydita/game-kit';
	import {
		TUTTI_FRUTTI_CATEGORY_NAME,
		tuttiFruttiWriteCategory,
		type TuttiFruttiPhaseViews,
	} from '@partydita/protocol';
	import { tick, untrack, type Snippet } from 'svelte';
	import type { AskNote } from '../asks';
	import { doneOf, refilled } from '../categoryWrite';
	import type { Play } from '../play';
	import type { Screen } from '../screen';

	let {
		view,
		screen,
		play,
		sending,
		said,
		note,
		table,
	}: {
		view: TuttiFruttiPhaseViews['category_write'];
		screen: Screen;
		play: Play;
		/** The player's category is on its way. */
		sending: boolean;
		/** What the room said of the player's last action. */
		said: AskNote | undefined;
		/** What the room said, drawn where it shows. */
		note: Snippet;
		/** The table's row, with who's done. */
		table?: Snippet | undefined;
	} = $props();

	const id = $props.id();
	let text = $state('');
	// The words the player last sent, to select them again where they're refused.
	let sent = '';
	let input: HTMLInputElement | undefined = $state();

	const done = $derived(doneOf(view, screen.you, screen.category));
	const refused = $derived(
		said?.kind === 'refused' && said.ask === 'category' && said.step === screen.step
			? said
			: undefined,
	);

	// What the player wrote, as their private view brings it: as the screen opens, as after the room
	// opened again, and each time it changes.
	const wrote = $derived(screen.category);
	$effect(() => {
		const category = wrote;
		untrack(() => {
			text = refilled(text, category, sending);
		});
	});

	// A refused category: back in the field to fix it, its words selected if they're still the ones
	// sent.
	$effect(() => {
		if (refused === undefined) return;
		void tick().then(() => {
			input?.focus();
			if (input && text === sent) input.select();
		});
	});

	const send = (): void => {
		const name = text.trim();
		if (name === '' || sending) return;
		sent = text;
		play.send('category', tuttiFruttiWriteCategory(name));
	};
</script>

<div class="phase">
	{#if screen.inAudience}
		{@render table?.()}
		<p class="help">{play.t('category.help')}</p>
		<div class="audience">
			<AudienceWait text={play.t('audience.noCategory')} />
		</div>
		{@render note()}
	{:else if screen.watching}
		{@render table?.()}
		<p class="help">{play.t('category.help')}</p>
		<div class="watching">
			<Panel><p>{watchingLineOf(screen, play.t('watching'), play.kit)}</p></Panel>
		</div>
		{@render note()}
	{:else}
		<label class="help" for="{id}-category">{play.t('category.help')}</label>
		<div class="entry" {@attach followKeyboard}>
			<div class="row">
				<div class="field" {@attach leaveOnBack(play.claimBack)}>
					<TextField
						id="{id}-category"
						bind:value={text}
						bind:input
						max={TUTTI_FRUTTI_CATEGORY_NAME.max}
						hint={play.t('category.hint')}
						enterkey="done"
						onenter={send}
					/>
				</div>
				<div class="send">
					<GameButton disabled={!screen.live || sending} onclick={send}>
						{play.t(done ? 'category.change' : 'category.send')}
					</GameButton>
				</div>
			</div>
			<!-- There from the start, unseen until the category's in, so that nothing moves as it comes. -->
			<p class={{ yours: true, unseen: !done }}>
				{play.t('category.yours', { name: screen.category ?? '' })}
			</p>
			<div class="progress">{@render table?.()}</div>
			{@render note()}
		</div>
	{/if}
</div>

<style>
	/* The production client's column, centered in a wider one. */
	.phase {
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		width: 100%;
		max-width: var(--kit-piece);
		margin-inline: auto;
	}

	p {
		margin: 0;
	}

	/* What to write names the field, in the body's words. */
	.help {
		font: var(--ui-text-body);
	}

	.yours {
		color: var(--ui-muted);
	}

	.watching {
		margin-top: var(--ui-space-3);
		font-weight: 700;
		text-align: center;
	}

	.audience {
		margin-top: var(--ui-space-3);
	}

	.entry {
		display: flex;
		flex-direction: column;
		margin-top: var(--ui-space-3);
		/* Scrolled into view with the room it needs above the keyboard. */
		scroll-margin-bottom: calc(var(--keyboard, 0px) + var(--ui-space-2));
	}

	.row {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-3);
	}

	.yours {
		margin-top: var(--ui-space-2);
		text-align: center;
	}

	/* Unseen, which no screen reader reads either. */
	.unseen {
		visibility: hidden;
	}

	.progress {
		margin-top: var(--ui-space-3);
	}

	/* With the phone's keyboard open over the page's foot, the field and "Done" sit right above it,
	   side by side, as wide as the screen, with what the room said under them, on a sheet. */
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

	.entry:global([data-keyboard]) .row {
		flex-direction: row;
		align-items: center;
	}

	.entry:global([data-keyboard]) .field {
		flex: 1;
		min-width: 0;
	}

	.entry:global([data-keyboard]) .send {
		flex: none;
	}

	.entry:global([data-keyboard]) .yours,
	.entry:global([data-keyboard]) .progress {
		display: none;
	}

	/* On a computer, as wide as the phase, the table's row first, under the header, then what to
	   write, and the field and "Done" side by side, "Done" as wide as its words. The entry lays out
	   its parts in the phase, but over a keyboard, as a tablet's, which it sits right above. */
	:global(html[data-layout='computer']) .phase {
		max-width: none;
	}

	:global(html[data-layout='computer']) .entry:not([data-keyboard]) {
		display: contents;
	}

	:global(html[data-layout='computer']) .entry:not([data-keyboard]) .row {
		margin-top: var(--ui-space-3);
	}

	:global(html[data-layout='computer']) .progress {
		order: -1;
		margin-top: 0;
	}

	:global(html[data-layout='computer']) .row {
		flex-direction: row;
		align-items: center;
	}

	:global(html[data-layout='computer']) .field {
		flex: 1;
		min-width: 0;
	}

	:global(html[data-layout='computer']) .send {
		flex: none;
	}
</style>
