<script lang="ts" module>
	// The 2D plaza, where the 3D one doesn't show: in its dusk colors and under its papel picado, the
	// plaza's name, a note on why it's flat with the way back to 3D where there is one, its table as a
	// big button that sits at it, and, in a room, who's there and where each one is, so that nobody
	// the 3D plaza would draw is missing here, with the game running and who only watches it.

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
	import type { Roster } from './roster';
	import { TABLES } from './tables';

	let {
		i18n,
		bar,
		foot,
		why,
		members,
		game,
		onSit,
		onShow,
	}: {
		i18n: I18n;
		/** How much of its top, in pixels, the screen's chip, gear and notices cover: it's left as sky. */
		bar: number;
		/** How much of its foot, in pixels, the screen's bar covers, which it leaves clear too. */
		foot: number;
		why: Flat;
		/** Who's in the room, in its order, and where each one is: none in no room. */
		members: Roster;
		/** The game running in the room, by its name in the language on screen, if any. */
		game?: string | undefined;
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

<section
	class="plaza"
	style:padding-top="{bar}px"
	style:--foot="{foot}px"
	aria-labelledby="{id}-tables"
>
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
		<h2 id="{id}-tables">{i18n.t('plaza.play')}</h2>
		<ul class="tables">
			{#each TABLES as table (table)}
				<li>
					<Button big onclick={() => onSit(table)}>{i18n.t('table.sit')}</Button>
				</li>
			{/each}
		</ul>
		{#if members.length > 0}
			<h2 id="{id}-members">{i18n.t('plaza.inRoom')}</h2>
			{#if game}
				<p class="game">{i18n.t('plaza.gameOn', { game })}</p>
			{/if}
			<ul class="members" aria-labelledby="{id}-members">
				{#each members as member (member.id)}
					<li class={{ away: member.away }}>
						<span class="name">
							{member.you ? i18n.t('plaza.you', { name: member.name }) : member.name}
						</span>
						<span class="where">
							{member.table ? i18n.t('plaza.atTable') : i18n.t('plaza.about')}
						</span>
						{#if member.watching}
							<span class="state">{i18n.t('plaza.watching')}</span>
						{/if}
						{#if member.away}
							<span class="state">{i18n.t('plaza.away')}</span>
						{/if}
					</li>
				{/each}
			</ul>
		{/if}
	</div>
</section>

<style>
	/* The 3D plaza's sky, from its top down to the warm light at the horizon, a deeper one than the
	   3D sky's peach, so that the plaza's white words read wherever the room's panel pushes them:
	   4.5:1 at least all the way down. */
	.plaza {
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		min-height: 100%;
		padding-right: calc(16px + env(safe-area-inset-right));
		padding-bottom: calc(32px + max(var(--foot), env(safe-area-inset-bottom)));
		padding-left: calc(16px + env(safe-area-inset-left));
		background: linear-gradient(#2a1a5c, #7a4290 55%, #b5543f);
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
		text-wrap: balance;
	}

	h2 {
		margin-top: 20px;
		font-size: 1.25rem;
	}

	.game {
		font-weight: 600;
	}

	/* One under another, as wide as the list under them. */
	.tables {
		display: grid;
		grid-template-columns: 1fr;
		gap: 12px;
		width: 100%;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	/* One line each, in the plaza's ink: the name, cut short where it doesn't fit, then where they
	   are, and whether they're away, which go under the name on a narrow screen. Someone away shows
	   dimmed, as in the 3D plaza. */
	.members {
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		gap: 4px;
		width: 100%;
		margin: 0;
		padding: 8px;
		border-radius: 16px;
		background: rgb(29 20 64 / 55%);
		list-style: none;
		text-align: start;
	}

	.members li {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0 8px;
		padding: 6px 8px;
	}

	.members li.away {
		opacity: 0.6;
	}

	.members .name {
		flex: 1 1 8em;
		min-width: 0;
		overflow: hidden;
		font-weight: 600;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.members .where,
	.members .state {
		flex: none;
		font-size: 0.875rem;
		opacity: 0.85;
	}
</style>
