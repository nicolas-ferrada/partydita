<script lang="ts">
	// Where the audience's card goes in the room's panel. Its code is a chunk of its own, fetched as
	// the player first joins a room's audience, never with the entry, and kept from then on.
	// Meanwhile nothing shows; a chunk that doesn't come says the device couldn't connect, with "Try
	// again", which fetches it again, or, where a newer build took it away, that a new version is
	// ready, with the platform's relaunch.
	import type { Platform, RoomConnection, RoomSnapshot, VersionCheck } from '@partydita/core';
	import { ChunkFailureNote, type I18n } from '@partydita/ui';
	import { untrack } from 'svelte';
	import type AudienceCard from './AudienceCard.svelte';
	import { createChunk } from './version/chunk.svelte';

	let {
		i18n,
		connection,
		room,
		version,
		relaunch,
	}: {
		i18n: I18n;
		/** The stay in the room: what the card asks goes out on it, on its server's clock. */
		connection: Pick<RoomConnection, 'act' | 'clock'>;
		/** The room as the stay has it now, with the player in its audience. */
		room: RoomSnapshot;
		/** Asked where the card's code didn't come, whether a newer build took it away. */
		version: VersionCheck;
		/** The platform's way to leave this version for the newer one. */
		relaunch: Platform['relaunch'];
	} = $props();

	const code = untrack(() =>
		createChunk(
			(): Promise<{ default: typeof AudienceCard }> => import('./AudienceCard.svelte'),
			version,
		),
	);
	const Card = $derived(code.module?.default);
	$effect(() => void untrack(code.fetch));
</script>

{#if Card}
	<Card {i18n} {connection} {room} />
{:else if code.failed}
	<ChunkFailureNote {i18n} failed={code.failed} {relaunch} onRetry={code.fetch} />
{/if}
