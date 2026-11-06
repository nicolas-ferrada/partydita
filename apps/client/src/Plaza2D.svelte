<script lang="ts" module>
	// The 2D plaza, where the 3D one doesn't show: in its dusk colors and under its papel picado, the
	// plaza's name, a note on why it's flat with the way back to 3D where there is one, and its tables
	// as big buttons that sit at them.

	/**
	 * Why the plaza is flat: the device can't draw the 3D one, the player turned it off, or it was
	 * too slow and hid itself.
	 */
	export type Flat = 'unavailable' | 'off' | 'tooSlow';
</script>

<script lang="ts">
	import type { MessageKey } from '@partydita/core';
	import type { TableId } from '@partydita/plaza';
	import { Button, type I18n } from '@partydita/ui';
	import { TABLE_NAMES, TABLES } from './tables';

	let {
		i18n,
		bar,
		why,
		onSit,
		onShow,
	}: {
		i18n: I18n;
		/** How much of its top, in pixels, the screen's bar covers: it's left as sky. */
		bar: number;
		why: Flat;
		onSit: (table: TableId) => void;
		/** Brings the 3D plaza back, where it can come back. */
		onShow?: (() => void) | undefined;
	} = $props();

	const NOTES = {
		unavailable: 'plaza.unavailable',
		off: 'plaza.off',
		tooSlow: 'plaza.tooSlow',
	} as const satisfies Record<Flat, MessageKey>;

	const id = $props.id();

	// Enough flags to cross the widest screen. A narrower one shows the middle ones.
	const FLAGS = 48;
</script>

<section class="plaza" style:padding-top="{bar}px" aria-labelledby="{id}-tables">
	<div class="garland" aria-hidden="true">
		{#each { length: FLAGS }, flag (flag)}
			<span></span>
		{/each}
	</div>
	<div class="square">
		<!-- The stage's sign: the page's own heading already names it to screen readers. -->
		<p class="sign" aria-hidden="true">{i18n.t('app.name')}</p>
		<p class="note">{i18n.t(NOTES[why])}</p>
		{#if onShow}
			<Button quiet onclick={onShow}>{i18n.t('plaza.show')}</Button>
		{/if}
		<h2 id="{id}-tables">{i18n.t('plaza.pickTable')}</h2>
		<ul class="tables">
			{#each TABLES as table (table)}
				<li>
					<Button big onclick={() => onSit(table)}>{i18n.t(TABLE_NAMES[table])}</Button>
				</li>
			{/each}
		</ul>
	</div>
</section>

<style>
	/* The 3D plaza's sky, from its top down to the warm light at the horizon. */
	.plaza {
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		min-height: 100%;
		padding-right: 16px;
		padding-bottom: 32px;
		padding-left: 16px;
		background: linear-gradient(#2a1a5c, #7a4290 55%, #ffb27a);
		color: #fff;
		text-align: center;
	}

	/* Papel picado on a string: cut paper flags in the plaza's colors, each with a hole cut out and
	   a scalloped edge, swinging a little either way. */
	.garland {
		display: flex;
		justify-content: center;
		gap: 6px;
		height: 44px;
		margin: 0 -16px;
		overflow: hidden;
		border-top: 2px solid rgb(255 255 255 / 40%);
	}

	.garland span {
		--flag: #ff5da2;
		flex: none;
		width: 30px;
		height: 36px;
		background: radial-gradient(circle at 50% 42%, transparent 4px, var(--flag) 4.5px);
		clip-path: polygon(
			0 0,
			100% 0,
			100% 84%,
			83% 100%,
			67% 84%,
			50% 100%,
			33% 84%,
			17% 100%,
			0 84%
		);
		transform: rotate(-3deg);
		transform-origin: top center;
	}

	.garland span:nth-child(even) {
		transform: rotate(3deg);
	}

	.garland span:nth-child(6n + 2) {
		--flag: #ff9f5b;
	}

	.garland span:nth-child(6n + 3) {
		--flag: #ffd166;
	}

	.garland span:nth-child(6n + 4) {
		--flag: #06d6a0;
	}

	.garland span:nth-child(6n + 5) {
		--flag: #4cc9f0;
	}

	.garland span:nth-child(6n) {
		--flag: #b388ff;
	}

	/* Centered in what's left of the screen, and from the top down where it doesn't fit. */
	.square {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 12px;
		width: 100%;
		max-width: 560px;
		margin: auto;
		padding-top: 24px;
	}

	p,
	h2 {
		margin: 0;
	}

	/* The logo's colors, from pink to yellow, with the plaza's ink under them. */
	.sign {
		background: linear-gradient(100deg, #fa2384, #fc685e 35%, #fda347 65%, #fdea5f);
		-webkit-background-clip: text;
		background-clip: text;
		color: transparent;
		font-size: clamp(3rem, 14vw, 5.5rem);
		font-weight: 800;
		line-height: 1.1;
		letter-spacing: -0.02em;
		filter: drop-shadow(0 4px 0 #1d1440);
	}

	/* Lines of even length where the browser can, rather than one word left alone on the last. */
	.note {
		max-width: 32ch;
		opacity: 0.85;
		text-wrap: balance;
	}

	h2 {
		margin-top: 20px;
		font-size: 1.25rem;
	}

	/* Two by two, whatever the screen. */
	.tables {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 12px;
		width: 100%;
		margin: 0;
		padding: 0;
		list-style: none;
	}
</style>
