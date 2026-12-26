<script lang="ts">
	// The round's writing, where everyone writes a but for their secret number, as the production
	// client's: the round's line on its card, with, for one who writes, their number in its yellow
	// box at the card's end; the first time on this device, a tip with an example and what the
	// numbers mean, which stays while they write and fades once their but is in; what to write, over
	// the field, which holds a but's longest length; Send, or Enter, which turns Change once their but
	// is in, with it under them as the room keeps it, in a place kept for it from the start, so that
	// nothing moves as it comes; "Another idea", dimmed while it's asked for, beside the line that
	// offers the idea under it, which goes into the field as if typed, in a place of its own that
	// holds whatever idea comes; how many have written; and what the room said.
	// While the phone's keyboard is open, the field and Send sit right above it with the player's
	// number beside them, which they need while they type, and what the room said under them; where
	// the screen is cramped, the round's line too, over them, as what they answer. What the field
	// holds goes as `but.ts` says. A refused but gives the field the focus back, its words selected
	// where they're still the ones sent, but not the one that went by itself as the time ran out. B or
	// Escape first leaves the field. Send taps as it's pressed. One who watches, or has no number this
	// round, is told they play from the next round, as a round of a match only that they watch. In
	// streamer mode, the number shows only in the secret card: a line in its box's place says so, the
	// tip asks for a but for "your number", and the line over the keyboard has none. Someone in the
	// audience, whose seat has no number and writes no but, reads under the card that it only votes.
	// On a computer, the field and Send lie in one row, and how many have written is the table's row's
	// to say, under the header.
	import {
		AudienceWait,
		followKeyboard,
		GameButton,
		Icon,
		ICONS,
		leaveOnBack,
		Panel,
		readyOf,
		takeTip,
		TextField,
		Tip,
		watchingLineOf,
		type AskNote,
	} from '@partydita/game-kit';
	import {
		RATE_BUT,
		rateAskIdea,
		rateDraftBut,
		rateWriteBut,
		type RatePhaseViews,
	} from '@partydita/protocol';
	import { tick, untrack, type Snippet } from 'svelte';
	import { fromStore } from 'svelte/store';
	import type { AskKind } from '../asks';
	import { createBut } from '../but';
	import ButCard from '../parts/ButCard.svelte';
	import type { Play } from '../play';
	import type { Refusal } from '../refusals';
	import type { Screen } from '../screen';
	import { doneOf, hasNews, SCALE, writesOf, yoursOf } from '../writing';

	let {
		view,
		screen,
		play,
		sending,
		said,
		note,
	}: {
		view: RatePhaseViews['writing'];
		screen: Screen;
		play: Play;
		/** The player's but is on its way. */
		sending: boolean;
		/** What the room said of the player's last ask. */
		said: AskNote<AskKind, Refusal> | undefined;
		/** What the room said, drawn where it shows. */
		note: Snippet;
	} = $props();

	const id = $props.id();

	const but = untrack(() =>
		createBut({
			write: (round, text) => play.send('write', rateWriteBut(round, text)),
			draft: (round, text) => play.act(rateDraftBut(round, text)),
			idea: (round) => play.send('idea', rateAskIdea(round)),
			clock: play.clock,
			timers: play.timers,
		}),
	);
	const field = fromStore(but);
	$effect(() => () => but.stop());

	const writes = $derived(writesOf(screen));
	const own = $derived(screen.writing);
	const held = $derived(own?.but ?? null);

	$effect(() => {
		but.see({
			round: view.round,
			writeEndsAt: view.writeEndsAt,
			live: screen.live,
			writes: writes === true,
			held,
		});
	});

	// Until the field sees the round, what the room has of it.
	const mine = $derived(field.current.round === view.round ? field.current : null);
	const text = $derived(mine?.text ?? held ?? '');
	const taken = $derived(mine?.taken ?? null);
	const yours = $derived(yoursOf(held, taken));
	const done = $derived(doneOf(view.ready, screen.you, yours));
	const news = $derived(hasNews({ text, done, held, taken }));
	const asking = $derived(mine?.asking === true);
	const progress = $derived(readyOf(view, play.seatOf, { bots: true }));
	// One who writes this round: seated with a number, never the audience's seat.
	const writer = $derived(writes === true && screen.number !== null && !screen.inAudience);

	let input: HTMLInputElement | undefined = $state();

	const refused = $derived(
		said?.kind === 'refused' && said.ask === 'write' && said.step === screen.step
			? said
			: undefined,
	);

	// A refused but: back in the field to fix it, its words selected if they're still the ones sent.
	// Not for the one that went by itself as the time ran out: the player was elsewhere by then.
	$effect(() => {
		if (refused === undefined) return;
		const wrote = untrack(() => mine?.wrote);
		if (wrote == null || wrote.byItself) return;
		void tick().then(() => {
			input?.focus();
			if (input && untrack(() => text).trim() === wrote.text) input.select();
		});
	});

	const send = (): void => {
		if (!screen.live || sending || !news) return;
		play.sound.play('tap');
		but.send();
	};
</script>

{#snippet scale()}
	<span class="example">{play.t('tip.example')}</span>
	<span class="scale">
		{#each SCALE as { value, label } (value)}
			<span class="anchor">
				<span class="value">{value}</span>
				<span class="meaning">{play.t(label)}</span>
			</span>
		{/each}
	</span>
{/snippet}

{#snippet number()}
	<div class="number">
		<span>{play.t('writing.number')}</span>
		<strong>{screen.number}</strong>
	</div>
{/snippet}

<div class={{ phase: true, writes: writes === true && screen.number !== null }}>
	<ButCard prompt={view.prompt} aside={writer && !screen.streamerMode ? number : undefined} />
	{#if writes === false}
		<div class="watching">
			<Panel><p>{watchingLineOf(screen, play.t('watching'), play.kit)}</p></Panel>
		</div>
		{@render note()}
	{:else if screen.inAudience}
		<div class="waiting">
			<AudienceWait text={play.t('audience.writing')} />
		</div>
		{@render note()}
	{:else if writes === true && screen.number !== null}
		<div class="told">
			{#if screen.streamerMode}
				<p class="elsewhere">
					<Icon icon={ICONS.visibilityOff} size={18} />
					<span>{play.t('writing.inCard')}</span>
				</p>
			{/if}
			<div class="tip">
				<Tip
					text={screen.streamerMode
						? play.t('tip.writeInCard')
						: play.t('tip.write', { number: screen.number })}
					when
					{done}
					take={() => takeTip(play.memory, 'write', screen)}
					extra={scale}
				/>
			</div>
		</div>
		<div class="written">
			<label class="help" for="{id}-but">{play.t('writing.help')}</label>
			<!-- Followed as the keyboard opens, and styled to dock, never moved: the field keeps the focus,
			     and the keyboard stays open. -->
			<div class="entry" {@attach followKeyboard}>
				<!-- The round's line again, for where the screen is too cramped to show the card, which
				     reads it to a screen reader. -->
				<p class="answers" aria-hidden="true">{view.prompt}</p>
				<div class="row">
					<!-- The number again, for over the keyboard, where the box above is out of sight; the
					     box reads it to a screen reader. -->
					{#if !screen.streamerMode}
						<span class="mine" aria-hidden="true">
							<span>{play.t('writing.number')}</span>
							<strong>{screen.number}</strong>
						</span>
					{/if}
					<div class="field" {@attach leaveOnBack(play.claimBack)}>
						<TextField
							id="{id}-but"
							value={text}
							bind:input
							max={RATE_BUT.max}
							hint={play.t('writing.hint')}
							capitalize="none"
							enterkey="done"
							oninput={(typed) => but.type(typed)}
							onenter={send}
						/>
					</div>
					<div class="send">
						<GameButton disabled={!screen.live || sending || !news} onclick={send}>
							{play.t(done ? 'writing.change' : 'writing.send')}
						</GameButton>
					</div>
				</div>
				<!-- The but as the room keeps it, in a place kept from the start for the two lines a but's
				     longest takes, unseen until it's in, so that nothing moves as it comes or changes. -->
				<p class="yours">
					<span class="room" aria-hidden="true">&nbsp;<br />&nbsp;</span>
					<span class={{ words: true, unseen: !done || yours === null }}>
						{play.t('writing.yours', { text: yours ?? '' })}
					</span>
				</p>
				{#if own?.idea}
					{@const idea = own.idea}
					<div class="ideas">
						<p class="offer">{play.t('writing.ideas')}</p>
						<GameButton
							look="secondary"
							small
							narrow
							disabled={!screen.live || asking || own.ideasLeft === 0}
							onclick={() => but.idea()}
						>
							{#if own.ideasLeft === 0}
								{play.t('writing.noMoreIdeas')}
							{:else if own.ideasLeft === 1}
								{play.t('writing.anotherIdeaOne')}
							{:else}
								{play.t('writing.anotherIdea', { count: own.ideasLeft })}
							{/if}
						</GameButton>
					</div>
					<!-- The idea's place, three lines of its words on a phone and two on a computer, kept
					     from the start whatever idea comes, since the contract documents no longest one: the
					     card sits at its top and grows into it, and an idea longer still shows its first
					     lines, whole to a screen reader and in the field once taken. -->
					<div class="place">
						<span class="room" aria-hidden="true">
							&nbsp;<br />&nbsp;<span class="third"><br />&nbsp;</span>
						</span>
						<button type="button" class="idea" onclick={() => but.type(idea)}>
							<span class="bulb"><Icon icon={ICONS.lightbulb} size={20} /></span>
							<span class="text">{idea}</span>
						</button>
					</div>
				{/if}
				<p class="progress">{play.t('writing.progress', progress)}</p>
				{@render note()}
			</div>
		</div>
	{:else}
		{@render note()}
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

	.told,
	.written {
		display: flex;
		flex-direction: column;
	}

	p {
		margin: 0;
	}

	.watching {
		margin-top: var(--ui-space-3);
		font: var(--ui-text-subheading);
		text-align: center;
	}

	.waiting {
		margin-top: var(--ui-space-3);
	}

	/* The player's secret number at the card's end, in the primary's yellow: the but has to bring the
	   10 down to it. */
	.number {
		box-sizing: border-box;
		display: flex;
		flex: none;
		flex-direction: column;
		align-items: center;
		min-width: 76px;
		padding: var(--ui-space-2) var(--ui-space-3);
		border-radius: var(--ui-radius-field);
		background: var(--ui-primary);
		color: var(--ui-ink);
		font: var(--ui-text-chip);
		white-space: nowrap;
	}

	/* The board's own size, under the scale's title, which is the words' and not a number's. */
	.number strong {
		font-size: 34px;
		font-weight: 700;
		line-height: 1;
	}

	/* In streamer mode, where the number's box would be: that it's in the secret card. */
	.elsewhere {
		display: flex;
		align-items: center;
		align-self: center;
		gap: var(--ui-space-2);
		margin-top: var(--ui-space-3);
		padding: var(--ui-space-2) var(--ui-space-4);
		border-radius: var(--ui-radius-chip);
		background: var(--ui-surface);
		color: var(--ui-text);
		font: var(--ui-text-label);
		text-align: center;
	}

	.tip {
		margin-top: var(--ui-space-3);
	}

	/* What to write, named the field's label, quieter, over it: high on the sky, where the quieter
	   words read whatever the bubbles behind them. */
	.help {
		margin-top: var(--ui-space-3);
		color: var(--ui-muted);
		font: var(--ui-text-small);
	}

	/* Words under the field, lower on the sky, are the theme's words rather than its quieter ones:
	   at the sky's foot, under two bubbles, the quieter ones come short of 4.5:1. */
	.yours,
	.offer,
	.progress {
		color: var(--ui-text);
		font: var(--ui-text-small);
	}

	/* The tip's ink words, a little bigger where they're a number. */
	.example {
		display: block;
		font: var(--ui-text-chip);
	}

	/* A guess's lowest, middle and highest, in three equal columns. */
	.scale {
		display: flex;
		margin-top: var(--ui-space-2);
	}

	.anchor {
		display: flex;
		flex: 1;
		flex-direction: column;
		align-items: center;
		text-align: center;
	}

	.value {
		font: var(--ui-text-heading);
		line-height: 1.1;
	}

	.meaning {
		font: var(--ui-text-key);
	}

	.entry {
		display: flex;
		flex-direction: column;
		margin-top: var(--ui-space-2);
		/* Scrolled into view with the room it needs above the keyboard. */
		scroll-margin-bottom: calc(var(--keyboard, 0px) + var(--ui-space-2));
	}

	/* The field over Send. */
	.row {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-2);
	}

	.answers,
	.mine {
		display: none;
	}

	/* With the phone's keyboard open over the page's foot, they sit right above it, as wide as the
	   screen, on the sheet's tone, whatever the phase shows behind them, with what the room said
	   under them. */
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

	/* Over the keyboard, or cramped where the page itself shrinks, only what the player types needs
	   stays, so that it fits what's left and scrolls into it whole. */
	.entry:global([data-keyboard]) .yours,
	.entry:global([data-keyboard]) .ideas,
	.entry:global([data-keyboard]) .place,
	.entry:global([data-keyboard]) .progress,
	.entry:global([data-cramped]) .yours,
	.entry:global([data-cramped]) .ideas,
	.entry:global([data-cramped]) .place,
	.entry:global([data-cramped]) .progress {
		display: none;
	}

	/* Over the keyboard, or cramped, one line: the player's number, the field and Send. */
	.entry:global([data-keyboard]) .row,
	.entry:global([data-cramped]) .row {
		flex-direction: row;
		align-items: center;
	}

	.entry:global([data-keyboard]) .mine,
	.entry:global([data-cramped]) .mine {
		display: flex;
	}

	.entry:global([data-keyboard]) .field,
	.entry:global([data-cramped]) .field {
		flex: 1;
		min-width: 0;
	}

	.entry:global([data-keyboard]) .send,
	.entry:global([data-cramped]) .send {
		flex: none;
	}

	/* Cramped, as on a phone turned sideways, with the strip and the header out of the way and the
	   card out of sight, what the field answers shows over the line. */
	.entry:global([data-cramped]) .answers {
		display: block;
	}

	.answers {
		margin-bottom: var(--ui-space-1);
		font: var(--ui-text-subheading);
		overflow-wrap: anywhere;
	}

	/* The yellow box's number, as tall as the field beside it. */
	.mine {
		box-sizing: border-box;
		flex: none;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		height: var(--ui-size-control);
		padding: 0 var(--ui-space-2);
		border-radius: var(--ui-radius-field);
		background: var(--ui-primary);
		color: var(--ui-ink);
		font: var(--ui-text-key);
		white-space: nowrap;
	}

	.mine strong {
		font: var(--ui-text-heading);
		line-height: 1.1;
	}

	/* Its words over two lines' room, the most a but's longest length takes in the column. */
	.yours {
		display: grid;
		margin-top: var(--ui-space-2);
		text-align: center;
		overflow-wrap: anywhere;
	}

	.yours > *,
	.place > * {
		grid-area: 1 / 1;
		min-width: 0;
	}

	/* Unseen, which no screen reader reads either. */
	.room,
	.unseen {
		visibility: hidden;
	}

	/* The offer at the start, and "Another idea" at the end, under it where both don't fit. */
	.ideas {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--ui-space-1) var(--ui-space-3);
		margin-top: var(--ui-space-4);
	}

	/* The idea's place: a card's padding around three lines of its words, a phone's, or two, a
	   computer's, which hold in its wider column what three do in a phone's. */
	.place {
		display: grid;
		margin-top: var(--ui-space-2);
	}

	.place > .room {
		box-sizing: border-box;
		padding-block: var(--ui-space-3);
		font: var(--ui-text-option);
	}

	/* The whole card takes the idea: a tap, a click, Enter or a controller's A. At the place's top,
	   as tall as its words, which grow into the place. */
	.idea {
		box-sizing: border-box;
		display: flex;
		align-self: start;
		align-items: center;
		gap: var(--ui-space-3);
		width: 100%;
		min-height: var(--ui-size-control);
		margin: 0;
		padding: var(--ui-space-3) var(--ui-space-4);
		border: 0;
		border-radius: var(--ui-radius-option);
		background: var(--ui-surface);
		color: var(--ui-text);
		font: var(--ui-text-option);
		text-align: start;
		overflow-wrap: anywhere;
		cursor: pointer;
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	.bulb {
		display: inline-flex;
		flex: none;
		color: var(--ui-primary);
	}

	/* Its words, as many lines as the place has, an ellipsis ending the last where they go on. */
	.text {
		display: -webkit-box;
		overflow: hidden;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 3;
		line-clamp: 3;
	}

	/* Under a mouse, and pressed, the raised tone, where the theme's words still read. */
	@media (hover: hover) {
		.idea:hover {
			background: var(--ui-raised);
		}
	}

	.idea:active {
		background: var(--ui-raised);
	}

	.idea:focus {
		outline: var(--ui-size-ring) solid var(--ui-ring);
		outline-offset: var(--ui-size-ring-offset);
	}

	/* A click or a tap shows no ring, and the keyboard and a gamepad do, as on every button. */
	:global(html:not([data-gamepad])) .idea:focus:not(:focus-visible) {
		outline: none;
	}

	.progress {
		margin-top: var(--ui-space-3);
		text-align: center;
	}

	/* On a computer, the field and Send in one row, Send as wide as its words, and how many have
	   written in the table's row under the header. */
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

	:global(html[data-layout='computer']) .progress {
		display: none;
	}

	:global(html[data-layout='computer']) .third {
		display: none;
	}

	:global(html[data-layout='computer']) .text {
		-webkit-line-clamp: 2;
		line-clamp: 2;
	}

	/* On a phone turned sideways, whose height is short, the field and what's under it at the right of
	   the card and its tip, and the field and Send in one row. */
	:global(html[data-sideways]) .writes {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		grid-template-rows: auto 1fr;
		column-gap: var(--ui-space-4);
		max-width: none;
	}

	:global(html[data-sideways]) .written {
		grid-area: 1 / 2 / -1;
	}

	:global(html[data-sideways]) .help {
		margin-top: 0;
	}

	:global(html[data-sideways]) .row {
		flex-direction: row;
		align-items: center;
	}

	:global(html[data-sideways]) .field {
		flex: 1;
		min-width: 0;
	}

	:global(html[data-sideways]) .send {
		flex: none;
	}

	:global(html[data-sideways]) .ideas {
		margin-top: var(--ui-space-2);
	}
</style>
