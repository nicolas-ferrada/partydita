<script lang="ts">
	// What a place says where a chunk of the app's code it shows didn't come (core's `fetchChunk`):
	// with a newer build out, "A new version is ready" with the platform's relaunch, since this page
	// can no longer fetch it, or the line alone where the platform has none; otherwise, the place's
	// own words for a failed fetch, "Couldn't connect" unless it has others, with "Try again".
	import type { ChunkFailure, Platform } from '@partydita/core';
	import type { ComponentProps } from 'svelte';
	import FailureNote from './FailureNote.svelte';
	import type { I18n } from './i18n.svelte';

	type Note = ComponentProps<typeof FailureNote>['note'];

	const OFFLINE: Note = { text: 'failure.offline', retry: true };

	let {
		i18n,
		failed,
		relaunch,
		offline = OFFLINE,
		onRetry,
	}: {
		i18n: I18n;
		/** Why the chunk didn't come. */
		failed: ChunkFailure;
		/** The platform's way to leave this version for the newer one. */
		relaunch: Platform['relaunch'];
		/** What the place says where the device couldn't connect, and whether it offers "Try again". */
		offline?: Note;
		/** Fetches the chunk again, where the device couldn't connect. */
		onRetry: () => void;
	} = $props();

	const leave = (): void => {
		if (relaunch.available) relaunch.run(i18n.t);
	};
</script>

{#if failed === 'outdated'}
	<FailureNote
		{i18n}
		note={{ text: 'newVersion.title', retry: relaunch.available }}
		retryLabel={relaunch.available ? relaunch.label : undefined}
		onRetry={leave}
	/>
{:else}
	<FailureNote {i18n} note={offline} {onRetry} />
{/if}
