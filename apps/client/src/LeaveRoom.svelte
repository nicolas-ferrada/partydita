<script lang="ts">
	// Asking to confirm leaving the room: a dialog over the whole screen, "Leave this room?", with
	// "Leave" and "Stay", and under them, the member's way to the room's audience instead, "Watch
	// from the audience", with what it does: their seat goes, and their points in a game running
	// stay. It opens with the focus on "Stay", so that a press meant for something else never
	// leaves, and gives the focus back to what had it. "Stay", a tap outside, Escape and B close it.
	// Watching closes it once the room answers, and its next `welcome` puts the player in the
	// audience; a refusal says why in the dialog, and no answer offers "Try again".
	import type { RoomConnection } from '@partydita/core';
	import { Button, Dialog, type I18n } from '@partydita/ui';
	import { untrack } from 'svelte';
	import { fromStore } from 'svelte/store';
	import { createMoveToAudience } from './audienceAsks';

	let {
		i18n,
		connection,
		onLeave,
		onStay,
	}: {
		i18n: I18n;
		/** The stay in the room, which moving to its audience is asked on. */
		connection: Pick<RoomConnection, 'act'>;
		/** Leaves the room. */
		onLeave: () => void;
		/** Closes the dialog, in the room: as "Stay", and once the room moved the player. */
		onStay: () => void;
	} = $props();

	const id = $props.id();

	const move = untrack(() =>
		createMoveToAudience({ act: (action) => connection.act(action), onMoved: () => onStay() }),
	);
	const moving = fromStore(move);
	const note = $derived(moving.current.note);

	// The safe choice takes the focus first, before the dialog would take it on itself.
	const focusStay = (stay: HTMLElement) => {
		stay.querySelector('button')?.focus();
	};
</script>

<Dialog
	title={i18n.t('room.leaveConfirm')}
	close={i18n.t('room.stay')}
	asks
	busy={moving.current.sending}
	onClose={onStay}
>
	<div class="buttons">
		<Button icon="leave" onclick={onLeave}>{i18n.t('room.leave')}</Button>
		<span class="stay" {@attach focusStay}>
			<Button variant="secondary" onclick={onStay}>{i18n.t('room.stay')}</Button>
		</span>
	</div>
	<div class="watch">
		<Button variant="secondary" icon="eye" describedby="{id}-watch" onclick={move.move}>
			{i18n.t('toAudience.watch')}
		</Button>
		<p class="body" id="{id}-watch">{i18n.t('toAudience.body')}</p>
	</div>
	{#if note}
		<div class="note" role="alert">
			<p>{i18n.t(note.kind === 'refused' ? note.text : 'lobby.noAnswer')}</p>
			{#if note.kind === 'unanswered'}
				<Button variant="secondary" small onclick={move.retry}>{i18n.t('failure.retry')}</Button>
			{/if}
		</div>
	{/if}
</Dialog>

<style>
	p {
		margin: 0;
	}

	/* Side by side, each as wide as they share, where they fit, and one under the other where they
	   don't. */
	.buttons {
		display: flex;
		flex-wrap: wrap;
		gap: var(--ui-space-3);
	}

	.buttons > :global(*) {
		flex: 1 1 auto;
	}

	.stay {
		display: flex;
	}

	.stay > :global(button) {
		flex: 1 1 auto;
	}

	/* The way to the audience, set apart from leaving by a line, with what it does under it. */
	.watch {
		display: flex;
		flex-direction: column;
		align-items: stretch;
		gap: var(--ui-space-2);
		padding-top: var(--ui-space-4);
		border-top: var(--ui-size-divider) solid var(--ui-raised);
	}

	.watch .body {
		color: var(--ui-muted);
		font: var(--ui-text-small);
	}

	.note {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--ui-space-1) var(--ui-space-3);
		font: var(--ui-text-small);
	}
</style>
