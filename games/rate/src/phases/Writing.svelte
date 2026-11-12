<script lang="ts">
	// The round's writing, where everyone writes a but for their secret number, as the production
	// client's: the round's line on its card; then, for one who writes, their number in its yellow
	// box and what to write; the first time on this device, a tip over the field with an example and
	// what the numbers mean, which stays while they write and fades once their but is in; the field,
	// which holds a but's longest length, and Send, or Enter, which turns Change once their but is in,
	// with it under them as the room keeps it; an idea to take, which goes into the field as if typed,
	// and "Another idea", dimmed while it's asked for; how many have written; and what the room said.
	// While the phone's keyboard is open, the field and Send sit right above it with the player's
	// number beside them, which they need while they type, and what the room said under them; where
	// the screen is cramped, the round's line too, over them, as what they answer. What the field
	// holds goes as `but.ts` says. A refused but gives the field the focus back, its words selected
	// where they're still the ones sent, but not the one that went by itself as the time ran out. B or
	// Escape first leaves the field. Send taps as it's pressed. One who watches, or has no number this
	// round, is told they play from the next round. In streamer mode, the number shows only in the
	// secret card: a line in its box's place says so, the tip asks for a but for "your number", and
	// the line over the keyboard has none. Someone in the audience, whose seat has no number and
	// writes no but, reads under the card that it only votes.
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

<div class="phase">
	<ButCard prompt={view.prompt} />
	{#if writes === false}
		<div class="watching">
			<Panel><p>{play.t('watching')}</p></Panel>
		</div>
		{@render note()}
	{:else if screen.inAudience}
		<div class="waiting">
			<AudienceWait text={play.t('audience.writing')} />
		</div>
		{@render note()}
	{:else if writes === true && screen.number !== null}
		{#if screen.streamerMode}
			<p class="elsewhere">
				<Icon icon={ICONS.visibilityOff} size={18} />
				<span>{play.t('writing.inCard')}</span>
			</p>
		{:else}
			<div class="number">
				<span>{play.t('writing.number')}</span>
				<strong>{screen.number}</strong>
			</div>
		{/if}
		<label class="help" for="{id}-but">{play.t('writing.help')}</label>
		<Tip
			text={screen.streamerMode
				? play.t('tip.writeInCard')
				: play.t('tip.write', { number: screen.number })}
			when
			{done}
			take={() => takeTip(play.memory, 'write', screen)}
			extra={scale}
		/>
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
			{#if done && yours !== null}
				<p class="yours">{play.t('writing.yours', { text: yours })}</p>
			{/if}
			{#if own?.idea}
				{@const idea = own.idea}
				<p class="ideas">{play.t('writing.ideas')}</p>
				<button type="button" class="idea" onclick={() => but.type(idea)}>
					<span class="bulb"><Icon icon={ICONS.lightbulb} size={20} /></span>
					<span>{idea}</span>
				</button>
				<div class="another">
					<GameButton
						look="secondary"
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
			{/if}
			<p class="progress">{play.t('writing.progress', progress)}</p>
			{@render note()}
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

	p {
		margin: 0;
	}

	.watching {
		margin-top: 14px;
		font-weight: 700;
		text-align: center;
	}

	.waiting {
		margin-top: 14px;
	}

	/* In streamer mode, where the number's box would be: that it's in the secret card. */
	.elsewhere {
		display: flex;
		align-items: center;
		align-self: center;
		gap: 6px;
		margin-top: 14px;
		padding: 8px 16px;
		border: 1px solid rgb(255 255 255 / 18%);
		border-radius: 16px;
		background: rgb(255 255 255 / 8%);
		color: rgb(255 255 255 / 85%);
		font-weight: 700;
		text-align: center;
	}

	/* The player's secret number, big, in yellow: the but has to bring the 10 down to it. */
	.number {
		display: flex;
		flex-direction: column;
		align-items: center;
		align-self: center;
		margin-top: 14px;
		padding: 8px 22px;
		border-radius: 16px;
		background: var(--kit-yellow);
		color: var(--kit-ink);
		font-weight: 700;
	}

	.number strong {
		font-size: 44px;
		font-weight: 900;
		line-height: 1.1;
	}

	.help,
	.ideas,
	.yours,
	.progress {
		color: rgb(255 255 255 / 70%);
	}

	.help {
		margin-top: 6px;
		font-size: 13px;
		text-align: center;
	}

	.example {
		display: block;
		font-size: 13px;
		font-weight: 600;
	}

	/* A guess's lowest, middle and highest, in three equal columns. */
	.scale {
		display: flex;
		margin-top: 8px;
	}

	.anchor {
		display: flex;
		flex: 1;
		flex-direction: column;
		align-items: center;
		text-align: center;
	}

	.value {
		font-size: 20px;
		font-weight: 900;
		line-height: 1.1;
	}

	.meaning {
		font-size: 12px;
		font-weight: 600;
	}

	.entry {
		display: flex;
		flex-direction: column;
		margin-top: 12px;
		/* Scrolled into view with the room it needs above the keyboard. */
		scroll-margin-bottom: calc(var(--keyboard, 0px) + 8px);
	}

	/* The field over Send. */
	.row {
		display: flex;
		flex-direction: column;
		gap: 8px;
	}

	.answers,
	.mine {
		display: none;
	}

	/* With the phone's keyboard open over the page's foot, they sit right above it, as wide as the
	   screen, whatever the phase shows behind them, with what the room said under them. */
	.entry:global([data-keyboard]) {
		position: fixed;
		z-index: 1;
		right: 0;
		bottom: var(--keyboard);
		left: 0;
		margin: 0;
		padding: 6px calc(12px + env(safe-area-inset-right)) 6px calc(12px + env(safe-area-inset-left));
		border-radius: 16px 16px 0 0;
		background: var(--kit-bottom);
		box-shadow: 0 -4px 16px rgb(0 0 0 / 35%);
	}

	/* Over the keyboard, or cramped where the page itself shrinks, only what the player types needs
	   stays, so that it fits what's left and scrolls into it whole. */
	.entry:global([data-keyboard]) .yours,
	.entry:global([data-keyboard]) .ideas,
	.entry:global([data-keyboard]) .idea,
	.entry:global([data-keyboard]) .another,
	.entry:global([data-keyboard]) .progress,
	.entry:global([data-cramped]) .yours,
	.entry:global([data-cramped]) .ideas,
	.entry:global([data-cramped]) .idea,
	.entry:global([data-cramped]) .another,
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
		margin-bottom: 4px;
		font-size: 16px;
		font-weight: 800;
		line-height: 1.25;
		overflow-wrap: anywhere;
	}

	/* The yellow box's number, as tall as the field beside it. */
	.mine {
		box-sizing: border-box;
		flex: none;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		height: 56px;
		padding: 0 8px;
		border-radius: 14px;
		background: var(--kit-yellow);
		color: var(--kit-ink);
		font-size: 11px;
		font-weight: 700;
		line-height: 1.2;
		white-space: nowrap;
	}

	.mine strong {
		font-size: 26px;
		font-weight: 900;
		line-height: 1.1;
	}

	.yours {
		margin-top: 6px;
		text-align: center;
		overflow-wrap: anywhere;
	}

	.ideas {
		margin-top: 16px;
		font-size: 13px;
	}

	/* The whole card takes the idea: a tap, a click, Enter or a controller's A. */
	.idea {
		box-sizing: border-box;
		display: flex;
		align-items: center;
		gap: 10px;
		width: 100%;
		margin: 6px 0 0;
		padding: 12px;
		border: 0;
		border-radius: 14px;
		background: rgb(255 255 255 / 8%);
		color: inherit;
		font: inherit;
		font-weight: 600;
		text-align: start;
		overflow-wrap: anywhere;
		cursor: pointer;
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	.bulb {
		display: inline-flex;
		flex: none;
		color: var(--kit-yellow);
	}

	@media (hover: hover) {
		.idea:hover {
			background: rgb(255 255 255 / 12%);
		}
	}

	.idea:active {
		background: rgb(255 255 255 / 14%);
	}

	.idea:focus {
		outline: 3px solid #0b62d6;
		outline-offset: 3px;
	}

	/* A click or a tap shows no ring, and the keyboard and a gamepad do, as on every button. */
	:global(html:not([data-gamepad])) .idea:focus:not(:focus-visible) {
		outline: none;
	}

	.another {
		display: flex;
	}

	.progress {
		margin-top: 8px;
		text-align: center;
	}
</style>
