<script lang="ts">
	// A table's panel: the table's name, its game before it starts, the way back to the plaza and,
	// while the plaza draws, the switch that hides it, with a note when the plaza hid itself for being
	// too slow. In a room, the Impostor's table holds its lobby, and a note that the game will appear
	// there while one runs. The other tables' games are still to come, and a player in no room is
	// told to get into one first.
	import type { RoomConnection } from '@partydita/core';
	import type { TableId } from '@partydita/plaza';
	import { Button, type I18n } from '@partydita/ui';
	import { fromStore } from 'svelte/store';
	import ImpostorLobby from './ImpostorLobby.svelte';
	import { TABLE_NAMES } from './tables';

	let {
		table,
		i18n,
		connection,
		canHide,
		plazaHidden,
		tooSlow = false,
		onBack,
		onTogglePlaza,
	}: {
		table: TableId;
		i18n: I18n;
		/** The stay in the room the player is in, or none out of a room. */
		connection: RoomConnection | undefined;
		/** Whether there is a plaza to hide or show. */
		canHide: boolean;
		plazaHidden: boolean;
		/** Whether the plaza hid itself, too slow on this device, and hasn't been shown since. */
		tooSlow?: boolean;
		onBack: () => void;
		onTogglePlaza: () => void;
	} = $props();

	const id = $props.id();
	const stay = $derived(connection && fromStore(connection));
	// The room as it is, or as it last was while it opens again.
	const room = $derived(stay && 'room' in stay.current ? stay.current.room : undefined);
</script>

<section class="panel" aria-labelledby="{id}-name">
	<h2 id="{id}-name">{i18n.t(TABLE_NAMES[table])}</h2>
	{#if table !== 'impostor'}
		<p>{i18n.t('table.soon')}</p>
	{:else if connection === undefined}
		<p>{i18n.t('table.noRoom')}</p>
	{:else if room === undefined}
		<p>{i18n.t('room.connecting')}</p>
	{:else if room.view.game !== null}
		<p>{i18n.t('table.placeholder')}</p>
	{:else}
		<!-- A new stay starts the lobby over, with nothing on its way. -->
		{#key connection}
			<ImpostorLobby {i18n} {room} {connection} />
		{/key}
	{/if}
	{#if canHide && plazaHidden && tooSlow}
		<p role="status">{i18n.t('plaza.tooSlow')}</p>
	{/if}
	<div class="actions">
		<Button onclick={onBack}>{i18n.t('table.back')}</Button>
		{#if canHide}
			<Button quiet onclick={onTogglePlaza}>
				{i18n.t(plazaHidden ? 'table.showPlaza' : 'table.hidePlaza')}
			</Button>
		{/if}
	</div>
</section>

<style>
	/* From the top down, so that it follows the strip's edge as the strip moves. */
	.panel {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 16px;
		padding: 24px 16px;
		text-align: center;
	}

	h2 {
		margin: 0;
		font-size: 1.75rem;
	}

	p {
		margin: 0;
		opacity: 0.8;
	}

	.actions {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 12px;
	}
</style>
