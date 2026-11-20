<script lang="ts" generics="T">
	// A place that waits for what's coming: nothing of its own to see while the wait is short, though
	// the shape of what's coming holds its place meanwhile, unseen, so that nothing around it moves
	// as it shows, as a lobby's title over a place set in the middle of the height; then that shape,
	// from Skeleton's pieces, which stays a least time once it showed, so that it never flickers
	// (`createWait`, with the theme's times); then what came, which fades in, rising a few pixels,
	// where the shape held its place. The words that say what's on its way stay for screen readers
	// alone, as a status, while it waits, and the shape is out of reach: screen readers skip it, and
	// nothing of it takes the focus, not even a part that scrolls, as a strip of games wider than the
	// screen, which a browser would make a Tab stop of its own. With less motion, the shape holds
	// still and what comes shows at once. It lays out as if unwrapped, so that what it shows takes
	// its place in what holds it, in a column's gap or a grid's cell. What comes beside it, as a
	// game's stage, can follow its look, to show only once its shape has gone.
	import { createWait, type Wait, type WaitLook } from '@partydita/core';
	import { untrack, type Snippet } from 'svelte';
	import { MOTION } from './theme';

	let {
		value,
		waiting = true,
		shown = false,
		label,
		onLook,
		shape,
		children,
	}: {
		/** What came, once it's there, which what it shows is drawn from. */
		value?: T | undefined;
		/** Whether it's still on its way while there's no `value`: not once it failed. */
		waiting?: boolean;
		/**
		 * Whether the same shape showed already as the wait began, as a frame's while the code that
		 * waits came: it shows at once.
		 */
		shown?: boolean;
		/** What's on its way, for screen readers: none where another place of the same wait says it. */
		label?: string | undefined;
		/** Its look, each time it changes. */
		onLook?: ((look: WaitLook) => void) | undefined;
		/** The shape of what's coming. */
		shape: Snippet;
		/** What came, where it shows it itself. */
		children?: Snippet<[T]> | undefined;
	} = $props();

	const still = $derived(waiting && value === undefined);
	// As it starts, which the page draws first, and as it changes once the page runs.
	let look = $state<WaitLook>(untrack(() => (!still ? 'over' : shown ? 'shape' : 'unseen')));
	let wait: Wait | undefined;
	$effect(() => {
		wait = createWait({
			delay: MOTION.waitDelay,
			least: MOTION.waitLeast,
			timers: window,
			now: () => performance.now(),
			waiting: untrack(() => still),
			shown: untrack(() => shown),
			onLook: (next) => {
				look = next;
				onLook?.(next);
			},
		});
		return () => wait?.stop();
	});
	$effect(() => wait?.set(still));
</script>

{#if look === 'over'}
	{#if value !== undefined && children}
		<div class="came">{@render children(value)}</div>
	{/if}
{:else}
	{#if label}
		<p class="words" role="status">{label}</p>
	{/if}
	<div class={{ shape: true, unseen: look === 'unseen' }} aria-hidden="true" inert>
		{@render shape()}
	</div>
{/if}

<style>
	.came,
	.shape {
		display: contents;
	}

	/* Its place held, and nothing of it seen: what it holds inherits it. */
	.unseen {
		visibility: hidden;
	}

	.came > :global(*) {
		animation: came var(--ui-fade) ease-out;
	}

	@keyframes came {
		from {
			opacity: 0;
			transform: translateY(6px);
		}
	}

	/* Out of the way, and out of sight, but read. */
	.words {
		position: absolute;
		width: 1px;
		height: 1px;
		margin: 0;
		overflow: hidden;
		clip: rect(0 0 0 0);
		white-space: nowrap;
	}

	@media (prefers-reduced-motion: reduce) {
		.came > :global(*) {
			animation: none;
		}
	}
</style>
