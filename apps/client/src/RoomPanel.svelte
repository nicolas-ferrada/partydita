<script lang="ts">
	// The room the player is in, over the plaza: its code, that the player is getting in until the
	// room lets them, and "Leave", which asks first. A screen reader reads the getting in as it
	// changes.
	import type { RoomConnection } from '@partydita/core';
	import type { RoomRef } from '@partydita/protocol';
	import { Button, type I18n } from '@partydita/ui';
	import { fromStore } from 'svelte/store';

	let {
		i18n,
		room,
		connection,
		onLeave,
	}: {
		i18n: I18n;
		room: RoomRef;
		/** The stay in the room, which says how it goes. */
		connection: RoomConnection;
		/** Asks whether to leave the room. */
		onLeave: () => void;
	} = $props();

	const id = $props.id();
	const stay = $derived(fromStore(connection));
	const connecting = $derived(stay.current.phase === 'connecting');
</script>

<section class="panel" aria-labelledby="{id}-name">
	<h2 id="{id}-name">{i18n.t('room.name', { code: room.code })}</h2>
	<!-- There before what it says, so that a screen reader reads it as it shows. -->
	<p class="status" role="status">{connecting ? i18n.t('room.connecting') : ''}</p>
	<Button quiet onclick={onLeave}>{i18n.t('room.leave')}</Button>
</section>

<style>
	/* In the plaza's ink, over it and under the screen's bar: the room's name, how getting in goes and
	   "Leave" on one line, and the button under them where they don't fit. */
	.panel {
		box-sizing: border-box;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 8px 16px;
		max-width: 560px;
		margin: 8px auto 0;
		padding: 8px 8px 8px 16px;
		border-radius: 16px;
		background: rgb(29 20 64 / 88%);
		color: #fff;
		filter: drop-shadow(0 2px 6px rgb(0 0 0 / 35%));
	}

	h2 {
		margin: 0;
		font-size: 1.125rem;
		letter-spacing: 0.04em;
	}

	/* It takes what's left of the line, and pushes "Leave" to its end. */
	.status {
		flex: 1;
		margin: 0;
		font-size: 0.875rem;
		opacity: 0.85;
	}
</style>
