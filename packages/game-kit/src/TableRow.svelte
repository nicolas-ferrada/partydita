<script lang="ts">
	// The table's row, one piece on a phone and a computer, laid out by the page's layout. On a
	// computer, under the game's header: a chip for each one seated at the game, in the view's order,
	// with their face, their name, what the game notes of them, that they host, their points or their
	// level, what they gained, and its mark, a check for who did what the step asks and a ring around
	// the face for whose turn it is, the player's own chip outlined, and at a chip's end what the game
	// lets be done with it, as the host's "Remove" on a lobby's bot; then what the game puts at its
	// end, as the lobby's "Add a bot", and the count in its words, as "3/4 answered", at the far end.
	// It wraps, its chips never cut. On a phone, it's the who's-done row, as the production client's:
	// its words, then the faces of who did it, in the order they did it, wrapping and centered, and
	// nothing at all where it has neither. Each chip is one item to a screen reader, in its words.
	// What it shows is the game's, read off its view (`table.ts`): it draws it, and decides nothing.
	import { Avatar, Icon } from '@partydita/ui';
	import type { Snippet } from 'svelte';
	import type { PointsFormat } from './points';
	import { chipWords, valueWords, type MarkWords, type TableChip } from './table';
	import type { KitTranslate } from './texts';

	let {
		kit,
		chips,
		words,
		points,
		marks,
		action,
		end,
	}: {
		kit: KitTranslate;
		/** A chip for each one seated at the game, in the view's order (`tableOf`). */
		chips: readonly TableChip[];
		/** The count in the game's words, as "3/4 answered", or none. */
		words?: string | undefined;
		/** How the game words a count of points, where it does otherwise than game-kit. */
		points?: PointsFormat | undefined;
		/** How the game says the marks, as "answered", where it does otherwise than game-kit. */
		marks?: MarkWords | undefined;
		/**
		 * On a computer, at a chip's end: what the game lets be done with it, as the host's "Remove" on a
		 * lobby's bot, or nothing for a chip it lets nothing be done with.
		 */
		action?: Snippet<[TableChip]> | undefined;
		/** On a computer, after the chips: what the game puts there, as the host's "Add a bot". */
		end?: Snippet | undefined;
	} = $props();

	/** A face, as the who's-done row draws it on a phone, and in a chip on a computer. */
	const FACE = { phone: 22, computer: 28 } as const;

	// Nothing for a phone to show: no words, and nobody did it.
	const quiet = $derived(words === undefined && !chips.some(({ mark }) => mark === 'done'));
</script>

<div class={{ table: true, quiet }}>
	<ul class="chips">
		{#each chips as chip (chip.seat.id)}
			<li
				class={{
					chip: true,
					you: chip.you,
					done: chip.mark === 'done',
					turn: chip.mark === 'turn',
					away: chip.seat.away,
				}}
				style:--done-at={chip.doneAt}
			>
				<span class="said">{chipWords(kit, chip, { points, marks })}</span>
				<span class="drawn" aria-hidden="true">
					<span class="face">
						<Avatar
							id={chip.seat.id}
							nickname={chip.seat.name}
							avatar={chip.seat.avatar}
							size={FACE}
						/>
					</span>
					<span class="name">{chip.seat.name}</span>
					{#if chip.note !== null}
						<span class="note">{chip.note}</span>
					{/if}
					{#if chip.host}
						<span class="host"><Icon name="crown" small /></span>
					{/if}
					{#if chip.value !== null}
						<span class={{ value: true, level: 'level' in chip.value }}>
							{valueWords(kit, chip.value)}
						</span>
					{/if}
					{#if chip.gain > 0}
						<span class="gain">{kit('kit.gained', { points: chip.gain })}</span>
					{/if}
					{#if chip.mark === 'done'}
						<span class="check"><Icon name="check" small /></span>
					{/if}
				</span>
				{#if action}
					<span class="act">{@render action(chip)}</span>
				{/if}
			</li>
		{/each}
	</ul>
	{#if end}
		<div class="end">{@render end()}</div>
	{/if}
	{#if words !== undefined}
		<span class="words">{words}</span>
	{/if}
</div>

<style>
	/* On a phone, the who's-done row: its words first, 8 px before the faces, then a face for each one
	   who did it, in the order they did it, 4 px between any two, wrapping and centered; nothing else
	   of a chip, nor what the game puts at its end, nor the row itself where it has nothing to show. */
	.table {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: center;
		gap: var(--ui-space-1);
	}

	.quiet,
	.chip,
	.name,
	.note,
	.host,
	.value,
	.gain,
	.check,
	.act,
	.end {
		display: none;
	}

	/* Its chips lie in the row itself, with its words and its end, so that they wrap as one. */
	.chips {
		display: contents;
	}

	.chip.done {
		position: relative;
		display: inline-flex;
		order: var(--done-at);
	}

	.drawn,
	.face {
		display: inline-flex;
		flex: none;
		align-items: center;
	}

	.away .face {
		opacity: 0.4;
	}

	/* Quieter words, which read on the sky's foot under the bokeh, as white at 70% doesn't. */
	.words {
		order: -1;
		margin-inline-end: var(--ui-space-2);
		color: var(--ui-muted);
	}

	/* What a screen reader says of a chip: one item, in place of what the chip draws. */
	.said {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip: rect(0 0 0 0);
		white-space: nowrap;
	}

	/* On a computer, every chip in the view's order, 8 px apart, from the row's start, with what the
	   game puts after them, and the count in its words at the far end. */
	:global(html[data-layout='computer']) .table {
		justify-content: flex-start;
		gap: var(--ui-space-2);
	}

	:global(html[data-layout='computer']) .quiet,
	:global(html[data-layout='computer']) .end {
		display: flex;
	}

	/* A pill in the sheet's fill, its face at its start; the player's own, raised and outlined. A name
	   longer than the whole row is cut short, so that the chip itself never is. */
	:global(html[data-layout='computer']) .chip {
		position: relative;
		box-sizing: border-box;
		display: inline-flex;
		align-items: center;
		order: 0;
		max-width: 100%;
		min-height: var(--ui-size-control-small);
		padding: 0 var(--ui-space-3) 0 var(--ui-space-1);
		border-radius: calc(var(--ui-size-control-small) / 2);
		background: var(--ui-sheet);
	}

	:global(html[data-layout='computer']) .you {
		background: var(--ui-surface);
		box-shadow: inset 0 0 0 var(--ui-size-edge) var(--ui-border);
	}

	:global(html[data-layout='computer']) .drawn {
		/* Shrinks within its chip, past the shared rule's none, so that the name's ellipsis gets a
		   width to cut at. */
		flex: 0 1 auto;
		gap: var(--ui-space-2);
		min-width: 0;
		white-space: nowrap;
	}

	/* What the game lets be done with a chip, at its end inside it, where it lets anything be. */
	:global(html[data-layout='computer']) .act {
		display: inline-flex;
		flex: none;
		margin-inline: var(--ui-space-1) calc(-1 * var(--ui-space-2));
	}

	:global(html[data-layout='computer']) .act:empty {
		display: none;
	}

	:global(html[data-layout='computer']) .turn .face {
		border-radius: 50%;
		box-shadow: 0 0 0 var(--ui-size-edge) var(--ui-tip);
	}

	:global(html[data-layout='computer']) .name {
		display: block;
		min-width: 0;
		overflow: hidden;
		font: var(--ui-text-label);
		text-overflow: ellipsis;
	}

	:global(html[data-layout='computer']) .note,
	:global(html[data-layout='computer']) .level {
		display: block;
		color: var(--ui-muted);
		font: var(--ui-text-small);
	}

	:global(html[data-layout='computer']) .value:not(.level),
	:global(html[data-layout='computer']) .gain {
		display: block;
		font: var(--ui-text-label);
		font-variant-numeric: tabular-nums;
	}

	:global(html[data-layout='computer']) .gain,
	:global(html[data-layout='computer']) .check {
		color: var(--ui-success);
	}

	:global(html[data-layout='computer']) .host {
		color: var(--ui-primary);
	}

	:global(html[data-layout='computer']) .host,
	:global(html[data-layout='computer']) .check {
		display: inline-flex;
	}

	:global(html[data-layout='computer']) .words {
		order: 0;
		margin-inline: auto 0;
	}
</style>
