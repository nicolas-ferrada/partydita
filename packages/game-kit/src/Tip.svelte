<script lang="ts">
	// A first-time tip, as the production client's: a yellow bubble right over the control it's
	// about, pointing at it, the first time the player can use it on this device, with what the game
	// puts under its words, as an example. It takes its own room in the column, so it never covers a
	// control. It goes as the player acts, after its time where it has one, or with a tap on it, and
	// then only fades: its room stays until its moment passes, so nothing moves under the player's
	// finger while they act. With no time, it stays while its moment lasts (`tipShow.ts`). On a stream
	// page, it has no place, and never shows nor counts as seen.
	import type { Snippet } from 'svelte';
	import Icon from './Icon.svelte';
	import { ICONS } from './icons';
	import { onStreamPage } from './streamPage';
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

	const onStream = onStreamPage();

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
		onStream,
	});

	$effect(() => tip.see({ when, done }));
	$effect(() => () => tip.stop());
</script>

{#if !onStream()}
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
{/if}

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
		margin: 8px 0 4px;
		opacity: 0;
		pointer-events: none;
		transition: opacity 220ms cubic-bezier(0.215, 0.61, 0.355, 1);
		animation: in 220ms cubic-bezier(0.215, 0.61, 0.355, 1);
	}

	.below .bubble {
		flex-direction: column-reverse;
		margin: 4px 0 8px;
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
		padding: 9px 12px 10px;
		border: 0;
		border-radius: 14px;
		background: var(--kit-yellow);
		color: var(--kit-ink);
		font: inherit;
		font-size: 14px;
		font-weight: 800;
		line-height: 1.25;
		text-align: start;
		cursor: pointer;
	}

	.line {
		display: flex;
		align-items: flex-start;
		gap: 8px;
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
		margin-top: 8px;
		font-weight: 400;
	}

	/* The point, toward its control. */
	.arrow {
		width: 0;
		height: 0;
		border-top: 9px solid var(--kit-yellow);
		border-right: 9px solid transparent;
		border-left: 9px solid transparent;
	}

	.below .arrow {
		border-top: 0;
		border-bottom: 9px solid var(--kit-yellow);
	}
</style>
