<script lang="ts">
	// The first screen: the app's name, where it runs, the language switch and the build's commit,
	// so that a test names what it ran. The plaza loads behind it, and once it draws, it fills the
	// screen with those controls in a bar over it.
	import type { Device, MessageKey, Platform } from '@partydita/core';
	import { LanguageSwitch, type I18n } from '@partydita/ui';
	import { loadPlaza, type PlazaLoader, type PlazaState } from './plaza';
	import Readout from './Readout.svelte';

	let {
		platform,
		i18n,
		commit,
		plazaLoader,
		readout,
	}: {
		platform: Platform;
		i18n: I18n;
		commit: string;
		/** Fetches the plaza and creates it, with the build's options. */
		plazaLoader: PlazaLoader;
		/** Shows how the plaza draws, for a manual test. */
		readout: boolean;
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

	const attachPlaza = (host: HTMLElement) =>
		loadPlaza(host, plazaLoader, (state) => {
			plaza = state;
		});

	$effect(() => {
		document.documentElement.lang = i18n.locale;
	});
</script>

<!-- data-plaza says how the plaza is going: loading, drawn or failed. -->
<div class="plaza" data-plaza={plaza.kind} {@attach attachPlaza}></div>

<main class={{ over: drawn }}>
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
		{#if plaza.kind !== 'drawn'}
			<p role="status">
				{i18n.t(plaza.kind === 'loading' ? 'plaza.loading' : 'plaza.failed')}
			</p>
		{/if}
	</div>
	<div class="language">
		<LanguageSwitch {i18n} />
	</div>
	<p class="build">{i18n.t('build.label', { commit })}</p>
</main>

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
	}

	/* Behind everything, and hidden until its first frame: the screen shows it whole or not at all. */
	.plaza {
		position: fixed;
		inset: 0;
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

	/* Over the plaza: a bar along the top, over the sky, in the plaza's ink whatever the theme. */
	main.over {
		position: fixed;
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

	.readout {
		position: fixed;
		bottom: 8px;
		left: 8px;
	}
</style>
