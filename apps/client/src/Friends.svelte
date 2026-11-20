<script lang="ts">
	// Friends: the sheet from the bar out of a room, and from the room's chip in one. In no room, it's
	// titled "Play with friends", over the ways into one. In a room, its head is the room's: "Room"
	// over its code, big and set apart letter by letter to read out loud, or, while anyone in it
	// streams, the live chip in the
	// label's place, which screen readers still hear; then "Leave", small, which asks first, or in the
	// room's audience, which gives up no place there, leaves at once; then "Close". What it holds is
	// its holder's: the ways into a room, or the room's panel.
	import type { RoomConnection } from '@partydita/core';
	import type { RoomRef } from '@partydita/protocol';
	import { Button, LiveChip, Sheet, type I18n } from '@partydita/ui';
	import type { Snippet } from 'svelte';
	import { fromStore } from 'svelte/store';
	import type { LastRoom } from './lastRoom';
	import { isLive } from './liveRoom';
	import { isMember } from './roomMembers';

	let {
		i18n,
		room,
		lastRoom,
		covered = false,
		busy = false,
		onLeave,
		onLeaveNow,
		onClose,
		onHeight,
		children,
	}: {
		i18n: I18n;
		/** The room the player is in, and the stay there, which says how it goes: none out of one. */
		room: { readonly room: RoomRef; readonly connection: RoomConnection } | undefined;
		/** The room as the stay last had it, for once it's over. */
		lastRoom: LastRoom;
		/** Whether what it opened covers it, which keeps it out of reach. */
		covered?: boolean;
		/** Whether what it holds is still on its way, as the room's panel the first time. */
		busy?: boolean;
		/** Asks whether to leave the room. */
		onLeave: () => void;
		/** Leaves the room at once, from its audience, where the player has no place to give up. */
		onLeaveNow: () => void;
		onClose: () => void;
		/** Its height in CSS pixels, as it first lays out and on every change. */
		onHeight?: ((height: number) => void) | undefined;
		children: Snippet;
	} = $props();

	const stay = $derived(room && fromStore(room.connection));
	// The room as the stay has it, or as it last was once the stay is over, so that the head doesn't
	// change under what the panel says.
	const snapshot = $derived(
		room && stay && 'room' in stay.current
			? stay.current.room
			: room && lastRoom.of(room.connection),
	);
	const live = $derived(isLive(snapshot));
	// Put in the room's audience, as when it's full, the player isn't one of its members.
	const audience = $derived(snapshot !== undefined && !isMember(snapshot));
</script>

{#snippet roomHead()}
	<h2 class="room">
		<span class={{ label: true, hidden: live }}>{i18n.t('room.label')}</span>
		{#if live}
			<span class="mark">
				<LiveChip text={i18n.t('live.chip')} label={i18n.t('live.roomLabel')} />
			</span>
		{/if}
		<span class="code">{room?.room.code}</span>
	</h2>
{/snippet}

{#snippet leave()}
	<Button variant="secondary" small icon="leave" onclick={audience ? onLeaveNow : onLeave}>
		{i18n.t('room.leave')}
	</Button>
{/snippet}

<!-- One sheet whether in a room or not, so that it stays open, as it was, while a way in gets the
     player into one. -->
<Sheet
	title={room ? i18n.t('bar.room', { code: room.room.code }) : i18n.t('room.title')}
	head={room ? roomHead : undefined}
	end={room ? leave : undefined}
	close={i18n.t('friends.close')}
	{covered}
	{busy}
	{onClose}
	{onHeight}
>
	{@render children()}
</Sheet>

<style>
	/* "Room" over the code, which the label leaves room for, or the live chip in its place. */
	.room {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--ui-space-1);
		margin: 0;
	}

	.label {
		color: var(--ui-muted);
		font: var(--ui-text-small);
	}

	/* For screen readers only, while the live chip shows in its place. */
	.hidden {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip: rect(0 0 0 0);
		white-space: nowrap;
	}

	.mark {
		display: flex;
	}

	.code {
		font: var(--ui-text-title);
		letter-spacing: 0.15em;
	}
</style>
