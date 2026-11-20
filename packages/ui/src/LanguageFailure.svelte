<script lang="ts">
	// Where a switch of language failed, its texts unable to come: the language on screen stays and
	// says so, with "Try again", which asks for them once more; or, where a newer build took them
	// away, that a new version is ready, with the platform's relaunch. Nothing while no switch
	// failed. Its holder puts it where the switch has room for a line under it.
	import type { Platform } from '@partydita/core';
	import ChunkFailureNote from './ChunkFailureNote.svelte';
	import type { I18n } from './i18n.svelte';

	let {
		i18n,
		relaunch,
	}: {
		i18n: I18n;
		/** The platform's way to leave this version for the newer one. */
		relaunch: Platform['relaunch'];
	} = $props();
</script>

{#if i18n.failed}
	{@const failed = i18n.failed}
	<ChunkFailureNote
		{i18n}
		failed={i18n.outdated ? 'outdated' : 'offline'}
		{relaunch}
		offline={{ text: 'language.failed', retry: true }}
		onRetry={() => i18n.setLocale(failed)}
	/>
{/if}
