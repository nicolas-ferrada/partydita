<script lang="ts">
	// The notice that a new version of the app is ready, with the platform's way to get it: a
	// reload, or closing the app to open it again. Where the platform has none, it only tells.
	import type { Platform } from '@partydita/core';
	import { Button, type I18n } from '@partydita/ui';

	let {
		i18n,
		relaunch,
	}: {
		i18n: I18n;
		/** The platform's way to leave this version for the new one. */
		relaunch: Platform['relaunch'];
	} = $props();

	const id = $props.id();

	const leave = () => {
		if (relaunch.available) relaunch.run(i18n.t);
	};
</script>

<section class="notice" aria-labelledby="{id}-title">
	<h2 id="{id}-title">{i18n.t('newVersion.title')}</h2>
	{#if relaunch.available}
		<Button onclick={leave}>{i18n.t(relaunch.label)}</Button>
	{/if}
</section>

<style>
	/* In the plaza's ink, with its warm horizon's edge, whatever it shows over: the title and its
	   button on one line where they fit. */
	.notice {
		box-sizing: border-box;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 8px 16px;
		max-width: 560px;
		margin: 8px auto 0;
		padding: 12px 16px;
		border: 2px solid #ffb27a;
		border-radius: 12px;
		background: rgb(29 20 64 / 90%);
		color: #fff;
		filter: drop-shadow(0 2px 6px rgb(0 0 0 / 35%));
	}

	h2 {
		margin: 0;
		font-size: 1rem;
	}
</style>
