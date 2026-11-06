<script lang="ts">
	// The first screen: the app's name, where it runs, the language switch and the build's commit,
	// so that a test names what it ran. The plaza loads behind it, and once it draws, it fills the
	// screen with those controls in a bar over it. At a table, the plaza shrinks to a strip along
	// the top, or hides, and the table's panel takes the rest. Where the 3D plaza can't draw, the
	// 2D one fills the screen instead, and a table's panel all of it.
	import type { Device, MessageKey, Platform } from '@partydita/core';
	import type { TableId } from '@partydita/plaza';
	import { Button, LanguageSwitch, type I18n } from '@partydita/ui';
	import { fromStore } from 'svelte/store';
	import { loadPlaza, type PlazaLoader, type PlazaState } from './plaza';
	import Plaza2D from './Plaza2D.svelte';
	import Readout from './Readout.svelte';
	import TablePanel from './TablePanel.svelte';
	import { TABLE_NAMES } from './tables';
	import type { Views } from './views';

	let {
		platform,
		i18n,
		commit,
		plazaLoader,
		readout,
		views,
	}: {
		platform: Platform;
		i18n: I18n;
		commit: string;
		/** Fetches the plaza and creates it, with the build's options. */
		plazaLoader: PlazaLoader;
		/** Shows how the plaza draws, for a manual test. */
		readout: boolean;
		/** What the player looks at, the plaza or a table, and the moves between them. */
		views: Views;
	} = $props();

	const DEVICES = {
		desktop: 'device.desktop',
		mobile: 'device.mobile',
	} as const satisfies Record<Device, MessageKey>;

	const where = $derived(i18n.t(platform.name));
	const runningIn = $derived(
		platform.device
			? i18n.t('home.runningInOn', { platform: where, device: i18n.t(DEVICES[platform.device]) })
			: i18n.t('home.runningIn', { platform: where }),
	);
	// The same promise on every read. The screen shows how it's going and never waits for it.
	const ready = $derived(platform.lifecycle.available ? platform.lifecycle.ready() : undefined);

	let plaza = $state.raw<PlazaState>({ kind: 'loading' });
	const drawn = $derived(plaza.kind === 'drawn');
	const flat = $derived(plaza.kind === '2d');
	// The bar's height, which the 2D plaza leaves as sky.
	let barHeight = $state(0);

	const viewState = $derived(fromStore(views));
	const view = $derived(viewState.current.view);
	const near = $derived(viewState.current.near);
	const atTable = $derived(view.kind === 'table');
	const plazaHidden = $derived(view.kind === 'table' && view.plazaHidden);
	// The table whose panel shows, kept while the panel slides away so that it doesn't go blank.
	let lastTable: TableId | null = null;
	const panelTable = $derived.by(() => {
		if (view.kind === 'table') lastTable = view.table;
		return lastTable;
	});

	const attachPlaza = (host: HTMLElement) => {
		let disconnect: (() => void) | undefined;
		const close = loadPlaza(host, plazaLoader, (state) => {
			// A plaza that drew may fall back to the 2D one, and is let go first.
			disconnect?.();
			disconnect = undefined;
			plaza = state;
			if (state.kind === 'drawn') disconnect = views.connect(state.plaza);
		});
		return () => {
			disconnect?.();
			close();
		};
	};

	$effect(() => {
		document.documentElement.lang = i18n.locale;
	});

	// A part of the screen that goes away gives up the focus. It's inert as it goes, but browsers
	// without inert would keep a control in it focused, for Enter to press.
	const giveUpFocus = (away: boolean) => (element: HTMLElement) => {
		const focused = document.activeElement;
		if (away && focused instanceof HTMLElement && element.contains(focused)) focused.blur();
	};
</script>

<!-- data-plaza says how the plaza is going: loading, drawn, or 2d once the 2D plaza shows. -->
<div
	class={{ plaza: true, strip: atTable, stowed: plazaHidden }}
	data-plaza={plaza.kind}
	{@attach attachPlaza}
></div>

<main
	class={{ over: drawn || flat, away: atTable }}
	inert={atTable}
	bind:clientHeight={barHeight}
	{@attach giveUpFocus(atTable)}
>
	<h1>{i18n.t('app.name')}</h1>
	<div class="about">
		<p>{runningIn}</p>
		{#if ready}
			<p role="status">
				{#await ready}
					{i18n.t('status.loading', { platform: where })}
				{:then}
					{i18n.t('status.ready', { platform: where })}
				{:catch}
					{i18n.t('status.error', { platform: where })}
				{/await}
			</p>
		{/if}
		{#if plaza.kind === 'loading'}
			<p role="status">{i18n.t('plaza.loading')}</p>
		{/if}
	</div>
	<div class="language">
		<LanguageSwitch {i18n} />
	</div>
	<p class="build">{i18n.t('build.label', { commit })}</p>
</main>

{#if flat}
	<div class="flat" inert={atTable} {@attach giveUpFocus(atTable)}>
		<Plaza2D {i18n} bar={barHeight} onSit={views.sit} />
	</div>
{/if}

{#if drawn && !atTable && near}
	<div class="sit">
		<Button onclick={() => views.sit(near)}>
			{i18n.t('table.sit', { table: i18n.t(TABLE_NAMES[near]) })}
		</Button>
	</div>
{/if}

<!-- Under the strip, or the whole screen when there's no strip to show. -->
<div
	class={{ table: true, open: atTable, full: !drawn || plazaHidden }}
	inert={!atTable}
	{@attach giveUpFocus(!atTable)}
>
	{#if panelTable}
		<TablePanel
			name={i18n.t(TABLE_NAMES[panelTable])}
			{i18n}
			canHide={drawn}
			{plazaHidden}
			onBack={views.back}
			onTogglePlaza={() => views.setPlazaHidden(!plazaHidden)}
		/>
	{/if}
</div>

{#if readout && plaza.kind === 'drawn'}
	<div class="readout">
		<Readout plaza={plaza.plaza} {i18n} />
	</div>
{/if}

<style>
	:global(html) {
		color-scheme: light dark;
		font-family:
			system-ui,
			-apple-system,
			'Segoe UI',
			Roboto,
			sans-serif;
		line-height: 1.4;
		-webkit-text-size-adjust: 100%;
		text-size-adjust: 100%;
	}

	:global(body) {
		margin: 0;
		/* The strip's height at a table: the same share of every screen's height. It's a height in
		   viewport units because the panel's padding reads it too, and a padding's percentage is of
		   the width. Safari before 15.4 has no dvh and keeps vh. */
		--strip: 30vh;
		/* How the views move into each other: the strip and the panel share it, and it's about as
		   long as the plaza's camera takes to move. */
		--move-time: 0.7s;
		--move: var(--move-time) cubic-bezier(0.3, 0, 0.15, 1);
	}

	@supports (height: 1dvh) {
		:global(body) {
			--strip: 30dvh;
		}
	}

	/* Hidden until its first frame: the screen shows it whole or not at all. At a table it shrinks
	   to the strip, over the table's panel, and hidden it rises out of sight, its canvas kept. While
	   its WebGL context is lost, the canvas is clear, and the plaza's ink shows through it rather
	   than a blank page. */
	.plaza {
		position: fixed;
		z-index: 1;
		top: 0;
		right: 0;
		left: 0;
		height: 100%;
		background: rgb(29 20 64);
		transition:
			height var(--move),
			transform var(--move),
			visibility 0s;
	}

	.plaza.strip {
		height: var(--strip);
	}

	.plaza.stowed {
		transform: translateY(-100%);
		visibility: hidden;
		transition:
			height var(--move),
			transform var(--move),
			visibility 0s var(--move-time);
	}

	.plaza:not([data-plaza='drawn']) {
		visibility: hidden;
	}

	main {
		position: relative;
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 16px;
		/* Safari before 15.4 has no dvh and keeps vh; dvh leaves out a phone's browser bars. */
		min-height: 100vh;
		min-height: 100dvh;
		padding: 24px 16px;
		text-align: center;
	}

	h1 {
		margin: 0;
		font-size: 3rem;
	}

	p {
		margin: 0;
	}

	.about {
		display: flex;
		flex-direction: column;
		gap: 16px;
	}

	/* Small print: it's for whoever reports a test, not for play. */
	.build {
		font-size: 0.75rem;
		opacity: 0.7;
	}

	/* Over the plaza: a bar along the top, over the sky, in the plaza's ink whatever the theme. At a
	   table, it rises out of the strip's way. */
	main.over {
		position: fixed;
		z-index: 2;
		inset: 0 0 auto;
		display: grid;
		grid-template-columns: 1fr auto;
		align-items: center;
		gap: 0 12px;
		min-height: 0;
		padding: 8px 12px;
		background: rgb(29 20 64 / 75%);
		color: #fff;
		text-align: start;
		transition:
			transform var(--move),
			visibility 0s;
	}

	main.over.away {
		transform: translateY(-100%);
		visibility: hidden;
		transition:
			transform var(--move),
			visibility 0s var(--move-time);
	}

	/* Kept for screen readers, which announce the page by it: the stage's sign shows the name. */
	main.over h1 {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip: rect(0 0 0 0);
		white-space: nowrap;
	}

	main.over .about {
		grid-column: 1;
		gap: 0;
		font-size: 0.875rem;
	}

	main.over .language {
		grid-column: 2;
		grid-row: 1 / span 2;
	}

	main.over .build {
		grid-column: 1;
	}

	/* The 2D plaza fills the screen under the bar, as the 3D one does, and scrolls where it doesn't
	   fit. A table's panel covers it. */
	.flat {
		position: fixed;
		inset: 0;
		overflow-y: auto;
	}

	/* Near a table, the way to sit at it for a finger, a mouse or a focus. Over the test build's
	   readout, which a phone's narrow screen puts under it. */
	.sit {
		position: fixed;
		z-index: 4;
		bottom: 24px;
		left: 50%;
		transform: translateX(-50%);
		filter: drop-shadow(0 2px 6px rgb(0 0 0 / 35%));
		white-space: nowrap;
		animation: rise 0.25s ease-out;
	}

	@keyframes rise {
		from {
			opacity: 0;
			transform: translate(-50%, 8px);
		}
	}

	/* The table's panel, in the plaza's ink: it rises from below as the strip shrinks over it. It
	   fills the screen behind the strip, its content below it, so that no frame of a move ever
	   shows a gap between the two. With no strip, the content moves up to the top. */
	.table {
		position: fixed;
		inset: 0;
		box-sizing: border-box;
		padding-top: var(--strip);
		overflow: auto;
		visibility: hidden;
		background: rgb(29 20 64);
		color: #fff;
		transform: translateY(100%);
		transition:
			transform var(--move),
			padding-top var(--move),
			visibility 0s var(--move-time);
	}

	.table.open {
		visibility: visible;
		transform: none;
		transition:
			transform var(--move),
			padding-top var(--move),
			visibility 0s;
	}

	.table.open.full {
		padding-top: 0;
	}

	.readout {
		position: fixed;
		z-index: 3;
		bottom: 8px;
		left: 8px;
	}
</style>
