<script lang="ts">
	// Asking to confirm leaving the room: a dialog over the whole screen, "Leave this room?", with
	// "Stay" and "Leave", and under "or", the member's way to the room's audience instead, a row with
	// the audience's eye, "Watch from the audience", and what it does: their seat goes, and their
	// points in a game running stay. It opens with the focus on "Stay", so that a press meant for
	// something else never leaves, and gives the focus back to what had it. "Stay", a tap outside,
	// Escape and B close it. Watching closes it once the room answers, and its next `welcome` puts
	// the player in the audience; a refusal says why in the dialog, and no answer offers "Try again".
	import type { RoomConnection } from '@partydita/core';
	import { Button, Dialog, Icon, Row, Rows, type I18n } from '@partydita/ui';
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

{#snippet eye()}
	<span class="disc"><Icon name="eye" /></span>
{/snippet}

<Dialog
	title={i18n.t('room.leaveConfirm')}
	close={i18n.t('room.stay')}
	asks
	busy={moving.current.sending}
	onClose={onStay}
>
	<div class="buttons">
		<span class="stay" {@attach focusStay}>
			<Button variant="secondary" onclick={onStay}>{i18n.t('room.stay')}</Button>
		</span>
		<Button icon="leave" onclick={onLeave}>{i18n.t('room.leave')}</Button>
	</div>
	<p class="or">{i18n.t('room.or')}</p>
	<Rows>
		<Row
			title={i18n.t('toAudience.watch')}
			detail={i18n.t('toAudience.body')}
			mark={eye}
			onclick={move.move}
		/>
	</Rows>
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

	/* "or" in the middle of a line across the dialog, between leaving and watching instead. */
	.or {
		display: flex;
		align-items: center;
		gap: var(--ui-space-3);
		color: var(--ui-muted);
		font: var(--ui-text-small);
	}

	.or::before,
	.or::after {
		content: '';
		flex: 1;
		border-top: var(--ui-size-divider) solid var(--ui-raised);
	}

	/* The audience's eye in a disc of the raised tone. */
	.disc {
		display: grid;
		flex: none;
		place-items: center;
		width: var(--ui-size-round);
		height: var(--ui-size-round);
		border-radius: 50%;
		background: var(--ui-raised);
		color: var(--ui-text);
	}

	.note {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--ui-space-1) var(--ui-space-3);
		font: var(--ui-text-small);
	}
</style>
