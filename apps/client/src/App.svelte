<script lang="ts">
	// The first screen: the app's name, where it runs, the language switch, and the build's commit,
	// so that a test names what it ran.
	import type { Device, MessageKey, Platform } from '@partydita/core';
	import { LanguageSwitch, type I18n } from '@partydita/ui';

	let { platform, i18n, commit }: { platform: Platform; i18n: I18n; commit: string } = $props();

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

	$effect(() => {
		document.documentElement.lang = i18n.locale;
	});
</script>

<main>
	<h1>{i18n.t('app.name')}</h1>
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
	<LanguageSwitch {i18n} />
	<p class="build">{i18n.t('build.label', { commit })}</p>
</main>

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

	main {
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

	/* Small print: it's for whoever reports a test, not for play. */
	.build {
		font-size: 0.75rem;
		opacity: 0.7;
	}
</style>
