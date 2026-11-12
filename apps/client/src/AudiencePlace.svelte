<script lang="ts">
	// Where the audience's card goes in the room's panel. Its code is a chunk of its own, fetched as
	// the player first joins a room's audience, never with the entry, and kept from then on.
	// Meanwhile nothing shows; a chunk that doesn't come says the device couldn't connect, with "Try
	// again", which fetches it again.
	import type { RoomConnection, RoomSnapshot } from '@partydita/core';
	import { FailureNote, type I18n } from '@partydita/ui';
	import { untrack } from 'svelte';
	import type AudienceCard from './AudienceCard.svelte';

	let {
		i18n,
		connection,
		room,
	}: {
		i18n: I18n;
		/** The stay in the room: what the card asks goes out on it, on its server's clock. */
		connection: Pick<RoomConnection, 'act' | 'clock'>;
		/** The room as the stay has it now, with the player in its audience. */
		room: RoomSnapshot;
	} = $props();

	let Card = $state.raw<typeof AudienceCard>();
	let failed = $state(false);
	let fetching = false;
	const fetchCard = (): void => {
		if (fetching || Card !== undefined) return;
		fetching = true;
		failed = false;
		import('./AudienceCard.svelte').then(
			(module) => {
				fetching = false;
				Card = module.default;
			},
			() => {
				fetching = false;
				failed = true;
			},
		);
	};
	$effect(() => untrack(fetchCard));
</script>

{#if Card}
	<Card {i18n} {connection} {room} />
{:else if failed}
	<FailureNote
		{i18n}
		note={{ kind: 'note', text: 'failure.offline', retry: true }}
		onRetry={fetchCard}
	/>
{/if}
