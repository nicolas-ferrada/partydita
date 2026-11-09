<script lang="ts">
	// A game's screen as the production client frames it: on the background's gradient and its
	// bubbles, a column as wide as a phone and no wider than reads well on a computer, its header
	// fixed at the top and its phase under it, which scrolls on its own and comes in again as `enter`
	// changes. While the room opens again, a banner says so over it all. The game's line as it starts
	// shows over the header for a few seconds, and a game's own layers, such as a question or a sheet,
	// over everything, which takes no tap or focus meanwhile.
	// A game's foot, as its keyboard or a bar, stays fixed under the phase, out of what scrolls.
	import type { Snippet } from 'svelte';
	import { inertWhile } from '@partydita/ui';
	import Bubbles from './Bubbles.svelte';
	import { COLUMN_WIDTH } from './column';
	import Enter from './Enter.svelte';
	import { returnFocus } from './returnFocus.svelte';
	import StartLine from './StartLine.svelte';
	import type { KitTranslate } from './texts';
	import Theme from './Theme.svelte';

	let {
		kit,
		live,
		enter,
		startLine = null,
		covered = false,
		header,
		foot,
		layers,
		children,
	}: {
		kit: KitTranslate;
		/** The room is live: while it opens again, the banner shows. */
		live: boolean;
		/** What the phase comes in again on, as its phase, its round and its runoff. */
		enter: string;
		/** The game's line as it starts, while it shows, or null. */
		startLine?: string | null;
		/** A layer of the game's own shows over the screen, which takes nothing meanwhile. */
		covered?: boolean;
		header: Snippet;
		/** Under the phase, fixed as it scrolls, as a keyboard or a bar. */
		foot?: Snippet;
		/** The game's own layers, over the screen. */
		layers?: Snippet;
		children: Snippet;
	} = $props();

	returnFocus(() => covered);
</script>

<Theme>
	<div class="frame">
		<Bubbles />
		<!-- Out of reach while a layer covers it, by hand where the browser has no inert. -->
		<div class="screen" {@attach inertWhile(covered)}>
			{#if !live}
				<p class="banner" role="status">{kit('kit.reconnecting')}</p>
			{/if}
			<div class="column" style:max-width="var(--kit-column, {COLUMN_WIDTH}px)">
				<header class="head">{@render header()}</header>
				<div class="body">
					{#key enter}
						<Enter>{@render children()}</Enter>
					{/key}
				</div>
				{#if foot}
					<div class="foot">{@render foot()}</div>
				{/if}
			</div>
			{#if startLine !== null}
				<StartLine text={startLine} />
			{/if}
		</div>
		{@render layers?.()}
	</div>
</Theme>

<style>
	/* As tall as the game's place, whose height it fills and never grows past: the phase scrolls in
	   it, under the header. */
	.frame {
		position: relative;
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		height: 100%;
		min-height: 0;
		overflow: hidden;
		background: linear-gradient(var(--kit-top), var(--kit-bottom));
		white-space: normal;
	}

	.screen {
		position: relative;
		display: flex;
		flex: 1;
		flex-direction: column;
		min-height: 0;
	}

	.banner {
		margin: 0;
		padding: 6px 12px;
		background: var(--kit-yellow);
		color: var(--kit-ink);
		font-weight: 700;
		text-align: center;
	}

	.column {
		box-sizing: border-box;
		display: flex;
		flex: 1;
		flex-direction: column;
		width: 100%;
		min-height: 0;
		margin: 0 auto;
	}

	.head {
		flex: none;
		padding: 4px 16px 8px;
	}

	.body {
		flex: 1;
		min-height: 0;
		padding: 4px 16px 24px;
		overflow-y: auto;
		overscroll-behavior: contain;
	}

	/* As tall as what the game puts in it, with its own padding: the body gives up the height. */
	.foot {
		flex: none;
	}
</style>
