<script lang="ts">
	// A first-time tip, as the production client's: the tip's pink bubble right over the control it's
	// about, pointing at it, the first time the player can use it on this device, with what the game
	// puts under its words, as an example. It takes its own room in the column, so it never covers a
	// control. It goes as the player acts, after its time where it has one, or with a tap on it, and
	// then only fades: its room stays until its moment passes, so nothing moves under the player's
	// finger while they act. With no time, it stays while its moment lasts (`tipShow.ts`).
	import type { Snippet } from 'svelte';
	import Icon from './Icon.svelte';
	import { ICONS } from './icons';
	import { createTipShow, type TipLook } from './tipShow';

	let {
		text,
		when,
		done = false,
		hold,
		take,
		below = false,
		extra,
	}: {
		text: string;
		/** Its moment: the control it's about is there to use now. */
		when: boolean;
		/** The player did it: the tip goes. */
		done?: boolean;
		/** How long it stays, in milliseconds; without one, while its moment lasts. */
		hold?: number;
		/** Whether it shows at all: once on this device. Asked once, as its moment first comes. */
		take: () => boolean;
		/** It sits under its control, pointing up, rather than over it. */
		below?: boolean;
		/** What shows under its words, as an example or a scale, in its ink. */
		extra?: Snippet;
	} = $props();

	let look = $state.raw<TipLook>({ room: false, visible: false });
	const tip = createTipShow({
		hold: () => hold,
		take: () => take(),
		timers: {
			setTimeout: (run, ms) => window.setTimeout(run, ms),
			clearTimeout: (id) => window.clearTimeout(id),
		},
		show: (now) => {
			look = now;
		},
	});

	$effect(() => tip.see({ when, done }));
	$effect(() => () => tip.stop());
</script>

<div class={{ tip: true, below }} role="status">
	{#if look.room}
		<div class={{ bubble: true, visible: look.visible }}>
			<button type="button" tabindex="-1" class="body" onclick={() => tip.fade()}>
				<span class="line">
					<span class="bulb"><Icon icon={ICONS.lightbulb} size={18} /></span>
					<span class="text">{text}</span>
				</span>
				{#if extra}
					<span class="extra">{@render extra()}</span>
				{/if}
			</button>
			<span class="arrow" aria-hidden="true"></span>
		</div>
	{/if}
</div>

<style>
	.tip {
		display: flex;
		justify-content: center;
	}

	.bubble {
		display: flex;
		flex-direction: column;
		align-items: center;
		width: 100%;
		max-width: 440px;
		margin: var(--ui-space-2) 0 var(--ui-space-1);
		opacity: 0;
		pointer-events: none;
		transition: opacity 220ms cubic-bezier(0.215, 0.61, 0.355, 1);
		animation: in 220ms cubic-bezier(0.215, 0.61, 0.355, 1);
	}

	.below .bubble {
		flex-direction: column-reverse;
		margin: var(--ui-space-1) 0 var(--ui-space-2);
	}

	.visible {
		opacity: 1;
		pointer-events: auto;
	}

	@keyframes in {
		from {
			opacity: 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.bubble {
			transition: none;
			animation: none;
		}
	}

	.body {
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		width: 100%;
		margin: 0;
		padding: var(--ui-space-3) var(--ui-space-4);
		border: 0;
		border-radius: var(--ui-radius-tip);
		background: var(--ui-tip);
		color: var(--ui-ink);
		font: var(--ui-text-label);
		line-height: 1.35;
		text-align: start;
		cursor: pointer;
	}

	.line {
		display: flex;
		align-items: flex-start;
		gap: var(--ui-space-2);
	}

	.bulb {
		display: inline-flex;
		padding-top: 1px;
	}

	.text {
		flex: 1;
	}

	/* Under the words, as wide as the bubble, in its ink and the plain weight. */
	.extra {
		display: block;
		margin-top: var(--ui-space-2);
		font-weight: 400;
	}

	/* The point, toward its control. */
	.arrow {
		width: 0;
		height: 0;
		border-top: var(--ui-size-tip-arrow) solid var(--ui-tip);
		border-right: var(--ui-size-tip-arrow) solid transparent;
		border-left: var(--ui-size-tip-arrow) solid transparent;
	}

	.below .arrow {
		border-top: 0;
		border-bottom: var(--ui-size-tip-arrow) solid var(--ui-tip);
	}
</style>
