<script lang="ts">
	// Friends: the sheet from the room's chip, which opens by itself where home couldn't come. There,
	// it's titled "Play with friends", over the ways into a room. In a room, its head is the room's:
	// "Room" over its code, big and set apart letter by letter to read out loud, or, while anyone in
	// it streams, the live chip in the label's place, which screen readers still hear, and in a public
	// room its mark after either, a globe and "Public"; then "Leave", small, which asks first, or in
	// the room's audience, which gives up no place there, leaves at once, where leaving goes anywhere
	// new: back to the Activity's room from another, to the player's own room from a public one, and
	// otherwise only while someone else is in the room, never from the Activity's room, which home
	// would find again; then "Close". Over what it holds, why the player was taken home to this room,
	// where they didn't choose to come. What it holds is its holder's: the ways into a room, or the
	// room's panel.
	import type { RoomConnection } from '@partydita/core';
	import type { RoomRef } from '@partydita/protocol';
	import { Button, Chip, LiveChip, Sheet, type I18n } from '@partydita/ui';
	import type { Snippet } from 'svelte';
	import { fromStore } from 'svelte/store';
	import type { LastRoom } from './lastRoom';
	import { isLive } from './liveRoom';
	import { isMember } from './roomMembers';
	import { leaveGoesSomewhere, type Way } from './rooms';

	let {
		i18n,
		room,
		lastRoom,
		covered = false,
		busy = false,
		note,
		onLeave,
		onLeaveNow,
		onClose,
		onHeight,
		children,
	}: {
		i18n: I18n;
		/**
		 * The room the player is in, the way they came, and the stay there, which says how it goes:
		 * none out of one.
		 */
		room:
			| {
					readonly room: RoomRef;
					readonly way: Way;
					readonly connection: RoomConnection;
					readonly homeElsewhere?: true;
			  }
			| undefined;
		/** The room as the stay last had it, for once it's over. */
		lastRoom: LastRoom;
		/** Whether what it opened covers it, which keeps it out of reach. */
		covered?: boolean;
		/** Whether what it holds is still on its way, as the room's panel the first time. */
		busy?: boolean;
		/** Why the player was taken home to this room, in the language on screen, if they were. */
		note?: string | undefined;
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
	const isPublic = $derived(snapshot?.view.public === true);
	// Put in the room's audience, as when it's full, the player isn't one of its members.
	const audience = $derived(snapshot !== undefined && !isMember(snapshot));
	// Alone in a room of their own, home is this room, or one as empty, unless it's the Activity's the
	// player came from: Leave would go nowhere new. From a public room, it goes to their own.
	const leaves = $derived(room !== undefined && leaveGoesSomewhere(room, snapshot));
</script>

{#snippet roomHead()}
	<h2 class="room">
		<span class={{ label: true, hidden: live }}>{i18n.t('room.label')}</span>
		{#if live}
			<span class="mark">
				<LiveChip text={i18n.t('live.chip')} label={i18n.t('live.roomLabel')} />
			</span>
		{/if}
		{#if isPublic}
			<span class="mark"><Chip text={i18n.t('room.public')} icon="globe" inline /></span>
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
	end={room && leaves ? leave : undefined}
	close={i18n.t('friends.close')}
	{covered}
	{busy}
	{onClose}
	{onHeight}
>
	{#if note}
		<p class="note" role="alert">{note}</p>
	{/if}
	{@render children()}
</Sheet>

<style>
	/* "Room" over the code, which the label leaves room for, or the live chip in its place, and a public
	   room's mark after either, under it where the line has no room for both. */
	.room {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--ui-space-1) var(--ui-space-2);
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
		flex-basis: 100%;
		font: var(--ui-text-title);
		letter-spacing: 0.15em;
	}

	/* Why the player was taken home, over the room's panel, with the panel's own gap under it. */
	.note {
		margin: 0 0 var(--ui-space-4);
		font: var(--ui-text-body);
	}
</style>
