<script lang="ts">
	// One of the dilemma's two options, as the production client's half: rounded, filled in the
	// gradient of its side's answer option, A for the first and B for the second, its words big and
	// heavy in its middle, laid out at the half's width and drawn smaller as a whole where they'd be
	// taller than it, never cut; room is left on the side that faces the disc on the seam. The
	// player's pick is ringed in white inside its edge, with "Your pick" on a white badge at its outer
	// end, or a check before its words where the half is compact; the other side fades, and at the
	// reveal, the side fewer picked is washed out, the player's pick too. While the player may pick
	// it, it's a button, with a ring inside its edge while it has the focus, since the frame clips
	// what's outside it; otherwise, what a screen reader reads of it. What leads its words and what
	// follows them, as the reveal's share and faces, are its phase's.
	import { Icon, ICONS, optionFill } from '@partydita/game-kit';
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
		/** Which option it is, which gives it its color and its place. */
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
		 * draws the words smaller.
		 */
		lead?: Snippet<[compact: boolean]>;
		/** Under its words, unless the half is compact, as the reveal's faces. */
		after?: Snippet;
	} = $props();

	const mine = $derived(look === 'mine');

	// The height inside the half, and its content's own, which is drawn smaller to fit it.
	let room = $state<number>();
	let natural = $state<number>();
	const scale = $derived(
		room !== undefined && natural !== undefined && natural > room && room > 0 ? room / natural : 1,
	);
	const transform = $derived(`translateY(-50%)${scale < 1 ? ` scale(${scale})` : ''}`);
	// A compact half's marks before its words: the player's check, and what leads them.
	const marked = $derived(mine || lead !== undefined);
	const size = $derived(wordsSize({ sideBySide, compact, revealed: lead !== undefined, room }));
</script>

{#snippet fill()}
	<span class="room" bind:clientHeight={room}>
		<span class="fit" bind:offsetHeight={natural} style:transform>
			{#if compact}
				<span class={{ line: !sideBySide, column: sideBySide }}>
					{#if marked}
						<span class="marks">
							{#if mine}
								<Icon icon={ICONS.checkCircle} size={26} />
							{/if}
							{@render lead?.(true)}
						</span>
					{/if}
					<span class={{ words: true, start: !sideBySide && marked }} style:font-size="{size}px"
						>{text}</span
					>
				</span>
			{:else}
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
{/snippet}

{#if onpick === undefined}
	<div
		class={['half', look, { washed, second: side === 1, wide: sideBySide, compact }]}
		style:--fill={optionFill(side)}
		role="img"
		aria-label={label}
	>
		{@render fill()}
	</div>
{:else}
	<button
		type="button"
		class={['half', look, { washed, second: side === 1, wide: sideBySide, compact, waiting }]}
		style:--fill={optionFill(side)}
		data-half={side}
		aria-label={label}
		aria-pressed={mine}
		aria-disabled={waiting}
		onclick={() => {
			if (!waiting) onpick();
		}}
	>
		{@render fill()}
	</button>
{/if}

<style>
	/* The production client's half, as tall and wide as its place in the duel. Its padding leaves room
	   on the side that faces the disc: the first's below it, or at its right side by side, and the
	   second's above it, or at its left. */
	.half {
		--side: 20px;
		--end: 18px;
		--toward: 40px;
		--ring: 5px;
		position: relative;
		box-sizing: border-box;
		display: flex;
		width: 100%;
		height: 100%;
		min-width: 0;
		min-height: 0;
		margin: 0;
		padding: var(--end) var(--side) var(--toward);
		overflow: hidden;
		border: 0;
		border-radius: 22px;
		background: var(--fill);
		color: var(--kit-ink);
		font: inherit;
		font-weight: 800;
		line-height: 1.15;
		text-align: center;
		-webkit-tap-highlight-color: transparent;
	}

	.second {
		padding: var(--toward) var(--side) var(--end);
	}

	.wide {
		--side: 24px;
		--end: 20px;
		--toward: 60px;
		padding: var(--end) var(--toward) var(--end) var(--side);
	}

	.wide.second {
		padding: var(--end) var(--side) var(--end) var(--toward);
	}

	.compact {
		--side: 16px;
		--end: 8px;
		--toward: 22px;
		--ring: 3px;
	}

	/* The player's pick, ringed in white inside its edge. */
	.mine {
		box-shadow: inset 0 0 0 var(--ring) #fff;
	}

	.other {
		opacity: 0.55;
	}

	/* The side fewer picked, at the reveal: its color washed out, the production client's own, the
	   first's pink and the second's sky. */
	.washed {
		background: #c98aa6;
	}

	.washed.second {
		background: #7fa9ba;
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

	.words {
		display: block;
		max-width: 100%;
		overflow-wrap: anywhere;
		word-break: break-word;
	}

	/* A compact half: its check before its words, in one line, one over the other; or over them, side
	   by side, where each half is narrow. */
	.line {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 10px;
		width: 100%;
	}

	.column {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 4px;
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
		gap: 8px;
	}

	/* "Your pick", at the half's outer end: the top, or, for the second one under the first, its foot,
	   where the disc doesn't cover it. */
	.badge {
		position: absolute;
		top: 10px;
		left: 50%;
		display: flex;
		align-items: center;
		gap: 4px;
		padding: 4px 10px;
		border-radius: 12px;
		background: #fff;
		color: var(--kit-ink);
		font-size: 14px;
		font-weight: 900;
		line-height: 1.2;
		white-space: nowrap;
		transform: translateX(-50%);
	}

	.second:not(.wide) .badge {
		top: auto;
		bottom: 10px;
	}

	/* The words leave the badge its room, which ends about 35 px from the half's edge, at both ends,
	   so that they stay in the middle: drawn smaller where they'd reach it, never under it. */
	.mine:not(.compact) .room {
		margin: 20px 0;
	}

	/* A press lightens its gradient, while a press picks it: a shade of ink would take its words under
	   4.5:1 at the blue end. */
	button.half {
		cursor: pointer;
		touch-action: manipulation;
	}

	@media (hover: hover) {
		button.half:not(.waiting):hover {
			background-image:
				linear-gradient(rgb(var(--ui-text-rgb) / 12%), rgb(var(--ui-text-rgb) / 12%)), var(--fill);
		}
	}

	button.half:not(.waiting):active {
		background-image:
			linear-gradient(rgb(var(--ui-text-rgb) / 20%), rgb(var(--ui-text-rgb) / 20%)), var(--fill);
	}

	.waiting {
		cursor: default;
		opacity: 0.6;
	}

	/* The focus's ring, inside the half's edge and the pick's white one, in the half's ink, which
	   shows on both colors. */
	.half::after {
		position: absolute;
		inset: calc(var(--ring) + 3px);
		display: none;
		border: 3px solid var(--kit-ink);
		border-radius: calc(22px - var(--ring) - 3px);
		content: '';
		pointer-events: none;
	}

	.half:focus {
		outline: none;
	}

	.half:focus::after {
		display: block;
	}

	:global(html:not([data-gamepad])) .half:focus:not(:focus-visible)::after {
		display: none;
	}
</style>
