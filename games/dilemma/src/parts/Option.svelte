<script lang="ts">
	// One of the dilemma's two options, as the production client's half, in the look of an answer
	// option: rounded, filled in the gradient of its side's option, A for the first and B for the
	// second, its letter in a white disc over its words while it's picked, its words big and in ink
	// in its middle, laid out at the half's width and drawn smaller as a whole where they'd be taller
	// than it, never cut; room is left on the side that faces the disc on the seam. The player's pick
	// is ringed as anything picked among choices is, out of its edge, with "Your pick" on a badge at
	// its outer end, or a check before its words where the half is compact; the other side stays as it
	// is, since a press on it still changes the pick. One who can't pick, as one who watches, sees
	// both at the one look of what can't be used. At the reveal, the side fewer picked is washed out
	// to the theme's surface, the player's pick too, still ringed. While the player may pick it, it's
	// a button, ringed out of its edge while it has the focus; otherwise, what a screen reader reads
	// of it. What leads its words and what follows them, as the reveal's share and faces, are its
	// phase's.
	import { Icon, ICONS, optionFill, Ring, TILE_LETTERS } from '@partydita/game-kit';
	import type { DilemmaSide } from '@partydita/protocol';
	import type { Snippet } from 'svelte';
	import { wordsSize, type HalfLook } from '../duel';

	let {
		side,
		text,
		look,
		washed = false,
		compact,
		sideBySide,
		label,
		yours,
		onpick,
		waiting = false,
		lead,
		after,
	}: {
		/** Which option it is, which gives it its color, its letter and its place. */
		side: DilemmaSide;
		/** The option's words. */
		text: string;
		look: HalfLook;
		/** Washed out, as the side fewer picked at the reveal, whatever its look. */
		washed?: boolean;
		/** Lower than the production client's short half: smaller words, and a check for a badge. */
		compact: boolean;
		/** Beside the other half rather than over or under it. */
		sideBySide: boolean;
		/** What a screen reader says of it. */
		label: string;
		/** The badge's words on the player's pick. */
		yours: string;
		/** The player picks it. Without it, it's no button. */
		onpick?: (() => void) | undefined;
		/** The room opens again: a press does nothing meanwhile. */
		waiting?: boolean;
		/**
		 * Over its words, or beside the check where the half is compact, as the reveal's share, which
		 * draws the words smaller and takes the letter's place.
		 */
		lead?: Snippet<[compact: boolean]>;
		/** Under its words, unless the half is compact, as the reveal's faces. */
		after?: Snippet;
	} = $props();

	const mine = $derived(look === 'mine');
	const letter = $derived(TILE_LETTERS[side]);

	// The height inside the half, and its content's own, which is drawn smaller to fit it.
	let room = $state<number>();
	let natural = $state<number>();
	const scale = $derived(
		room !== undefined && natural !== undefined && natural > room && room > 0 ? room / natural : 1,
	);
	const transform = $derived(`translateY(-50%)${scale < 1 ? ` scale(${scale})` : ''}`);
	const size = $derived(wordsSize({ sideBySide, compact, revealed: lead !== undefined, room }));
	const classes = $derived([
		'half',
		look,
		{ washed, second: side === 1, wide: sideBySide, compact, waiting },
	]);
</script>

{#snippet face()}
	<span class="fill" style:--fill={optionFill(side)}>
		<span class="room" bind:clientHeight={room}>
			<span class="fit" bind:offsetHeight={natural} style:transform>
				{#if compact}
					<span class={{ line: !sideBySide, column: sideBySide }}>
						<span class="marks">
							{#if lead === undefined}
								<span class="letter" aria-hidden="true">{letter}</span>
							{/if}
							{#if mine}
								<Icon icon={ICONS.checkCircle} size={26} />
							{/if}
							{@render lead?.(true)}
						</span>
						<span class={{ words: true, start: !sideBySide }} style:font-size="{size}px"
							>{text}</span
						>
					</span>
				{:else}
					{#if lead === undefined}
						<span class="letter" aria-hidden="true">{letter}</span>
					{/if}
					{@render lead?.(false)}
					<span class="words" style:font-size="{size}px">{text}</span>
					{@render after?.()}
				{/if}
			</span>
		</span>
		{#if mine && !compact}
			<span class="badge">
				<Icon icon={ICONS.checkCircle} size={16} />
				{yours}
			</span>
		{/if}
	</span>
	{#if mine}
		<Ring radius="var(--ui-radius-tile)" />
	{/if}
{/snippet}

{#if onpick === undefined}
	<div class={classes} role="img" aria-label={label}>
		{@render face()}
	</div>
{:else}
	<button
		type="button"
		class={classes}
		data-half={side}
		aria-label={label}
		aria-pressed={mine}
		aria-disabled={waiting}
		onclick={() => {
			if (!waiting) onpick();
		}}
	>
		{@render face()}
	</button>
{/if}

<style>
	/* As tall and wide as its place in the duel: what its ring and the focus's reach, the half drawn
	   inside it, so that a faded half's focus ring doesn't fade with it. */
	.half {
		position: relative;
		box-sizing: border-box;
		display: flex;
		width: 100%;
		height: 100%;
		min-width: 0;
		min-height: 0;
		margin: 0;
		padding: 0;
		border: 0;
		border-radius: var(--ui-radius-tile);
		background: none;
		color: var(--ui-ink);
		font: inherit;
		font-weight: 700;
		line-height: 1.15;
		text-align: center;
		-webkit-tap-highlight-color: transparent;
	}

	/* The production client's half, in its option's gradient. Its padding leaves room on the side
	   that faces the disc: the first's below it, or at its right side by side, and the second's above
	   it, or at its left. */
	.fill {
		--side: 20px;
		--end: 18px;
		--toward: 40px;
		position: relative;
		box-sizing: border-box;
		display: flex;
		flex: 1;
		min-width: 0;
		min-height: 0;
		padding: var(--end) var(--side) var(--toward);
		overflow: hidden;
		border-radius: var(--ui-radius-tile);
		background-image: var(--fill);
	}

	.second .fill {
		padding: var(--toward) var(--side) var(--end);
	}

	.wide .fill {
		--side: 24px;
		--end: 20px;
		--toward: 60px;
		padding: var(--end) var(--toward) var(--end) var(--side);
	}

	.wide.second .fill {
		padding: var(--end) var(--side) var(--end) var(--toward);
	}

	.compact .fill {
		--side: 16px;
		--end: 8px;
		--toward: 22px;
	}

	/* Can't be picked, as by one who watches: the one look of what can't be used. */
	.off .fill,
	.waiting .fill {
		opacity: var(--ui-disabled);
	}

	/* The side fewer picked, at the reveal: washed out to the theme's surface, in its words. */
	.washed .fill {
		background-image: none;
		background-color: var(--ui-surface);
		color: var(--ui-text);
	}

	/* What's left inside the padding, where the content is drawn in the middle, smaller where it's
	   taller than it. */
	.room {
		position: relative;
		display: block;
		flex: 1;
		min-width: 0;
		min-height: 0;
	}

	.fit {
		position: absolute;
		top: 50%;
		right: 0;
		left: 0;
		display: flex;
		flex-direction: column;
		align-items: center;
		transform-origin: 50% 50%;
	}

	/* The option's letter, in its white disc, over its words or before them, as an answer's. */
	.letter {
		display: grid;
		flex: none;
		place-items: center;
		width: 30px;
		height: 30px;
		margin-bottom: var(--ui-space-2);
		border-radius: 50%;
		background: var(--ui-letter);
		color: var(--ui-ink);
		font: var(--ui-text-chip);
		line-height: 1;
	}

	.marks .letter {
		margin-bottom: 0;
	}

	.words {
		display: block;
		max-width: 100%;
		overflow-wrap: anywhere;
		word-break: break-word;
	}

	/* A compact half: its letter or its share, and its check, before its words, in one line, one
	   over the other; or over them, side by side, where each half is narrow. */
	.line {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: var(--ui-space-3);
		width: 100%;
	}

	.column {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--ui-space-1);
		width: 100%;
	}

	.line .words {
		min-width: 0;
	}

	.start {
		text-align: start;
	}

	.marks {
		display: flex;
		flex: none;
		align-items: center;
		gap: var(--ui-space-2);
	}

	/* "Your pick", at the half's outer end: the top, or, for the second one under the first, its foot,
	   where the disc doesn't cover it; in the picked ring's tone, with ink words. */
	.badge {
		position: absolute;
		top: var(--ui-space-3);
		left: 50%;
		display: flex;
		align-items: center;
		gap: var(--ui-space-1);
		padding: var(--ui-space-1) var(--ui-space-3);
		border-radius: var(--ui-radius-chip);
		background: var(--ui-selected);
		color: var(--ui-ink);
		font: var(--ui-text-chip);
		white-space: nowrap;
		transform: translateX(-50%);
	}

	.second:not(.wide) .badge {
		top: auto;
		bottom: var(--ui-space-3);
	}

	/* The words leave the badge its room, which ends about 35 px from the half's edge, at both ends,
	   so that they stay in the middle: drawn smaller where they'd reach it, never under it. */
	.mine:not(.compact) .room {
		margin: 20px 0;
	}

	/* Under a mouse, and pressed, the gradient brightens, while a press picks it: a shade of ink would
	   take its words under 4.5:1 at the blue end. */
	button.half {
		cursor: pointer;
		touch-action: manipulation;
	}

	@media (hover: hover) {
		button.half:not(.waiting):hover .fill {
			background-image:
				linear-gradient(rgb(var(--ui-text-rgb) / 12%), rgb(var(--ui-text-rgb) / 12%)), var(--fill);
		}
	}

	button.half:not(.waiting):active .fill {
		background-image:
			linear-gradient(rgb(var(--ui-text-rgb) / 20%), rgb(var(--ui-text-rgb) / 20%)), var(--fill);
	}

	.waiting {
		cursor: default;
	}

	/* The keyboard's and a controller's ring, out of the edge, over the pick's while it has the
	   focus: the pick still shows by its badge or its check. */
	.half:focus {
		outline: var(--ui-size-ring) solid var(--ui-ring);
		outline-offset: var(--ui-size-ring-offset);
	}

	:global(html:not([data-gamepad])) .half:focus:not(:focus-visible) {
		outline: none;
	}
</style>
