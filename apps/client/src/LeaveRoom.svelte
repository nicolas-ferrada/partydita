<script lang="ts">
	// Asking to confirm leaving the room: a small dialog over the screen, with "Leave" and "Stay", and
	// under them, the member's way to the room's audience instead, "Watch from the audience", with
	// what it does: their seat goes, and their points in a game running stay. It opens with the focus
	// on "Stay", so that a press meant for something else never leaves, and gives the focus back to
	// what had it. "Stay", a tap outside, Escape and B close it. Watching closes it once the room
	// answers, and its next `welcome` puts the player in the audience; a refusal says why in the
	// dialog, and no answer offers "Try again".
	import type { RoomConnection } from '@partydita/core';
	import { Button, type I18n } from '@partydita/ui';
	import { tick, untrack } from 'svelte';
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

	const open = (dialog: HTMLElement) => {
		const before = document.activeElement;
		dialog.querySelector<HTMLElement>('.stay button')?.focus();
		return () => {
			// Once the screen behind is no longer inert, which it is while this shows.
			void tick().then(() => {
				if (before instanceof HTMLElement && before.isConnected) before.focus();
			});
		};
	};
</script>

<div class="layer">
	<!-- Outside the dialog, a tap closes it. The keyboard and a gamepad close it with Escape and B, so
	     this takes no focus. -->
	<button
		type="button"
		class="outside"
		tabindex="-1"
		aria-label={i18n.t('room.stay')}
		onclick={onStay}
	></button>
	<div
		class="dialog"
		role="alertdialog"
		aria-modal="true"
		aria-labelledby="{id}-ask"
		aria-busy={moving.current.sending}
		{@attach open}
	>
		<p id="{id}-ask">{i18n.t('room.leaveConfirm')}</p>
		<div class="buttons">
			<Button describedby="{id}-ask" onclick={onLeave}>{i18n.t('room.leave')}</Button>
			<span class="stay">
				<Button quiet onclick={onStay}>{i18n.t('room.stay')}</Button>
			</span>
		</div>
		<div class="watch">
			<Button quiet describedby="{id}-watch" onclick={move.move}>
				{i18n.t('toAudience.watch')}
			</Button>
			<p class="body" id="{id}-watch">{i18n.t('toAudience.body')}</p>
		</div>
		{#if note}
			<div class="note" role="alert">
				<p>{i18n.t(note.kind === 'refused' ? note.text : 'lobby.noAnswer')}</p>
				{#if note.kind === 'unanswered'}
					<Button quiet onclick={move.retry}>{i18n.t('failure.retry')}</Button>
				{/if}
			</div>
		{/if}
	</div>
</div>

<style>
	/* Over the plaza, the screen's bar and its panels, and under the maintenance screen. The dialog
	   sits in the middle of the screen. */
	.layer {
		position: fixed;
		z-index: 6;
		inset: 0;
		box-sizing: border-box;
		display: flex;
		align-items: center;
		justify-content: center;
		padding: calc(16px + env(safe-area-inset-top)) calc(16px + env(safe-area-inset-right))
			calc(16px + env(safe-area-inset-bottom)) calc(16px + env(safe-area-inset-left));
	}

	.outside {
		position: absolute;
		inset: 0;
		padding: 0;
		border: 0;
		background: rgb(0 0 0 / 40%);
		cursor: default;
		-webkit-tap-highlight-color: transparent;
	}

	.dialog {
		position: relative;
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		gap: 16px;
		width: 100%;
		max-width: 360px;
		max-height: 100%;
		overflow-y: auto;
		padding: 16px;
		border-radius: 16px;
		background: rgb(48 36 98);
		color: #fff;
		box-shadow: 0 8px 24px rgb(0 0 0 / 50%);
	}

	p {
		margin: 0;
		font-weight: 600;
	}

	/* On one line where they fit, and one under the other where they don't. */
	.buttons {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}

	/* The way to the audience, set apart from leaving by a line, with what it does under it. */
	.watch {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 6px;
		padding-top: 14px;
		border-top: 1px solid rgb(255 255 255 / 15%);
	}

	.watch .body {
		font-size: 0.875rem;
		font-weight: 400;
		opacity: 0.8;
	}

	.note {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 4px 12px;
	}

	.note p {
		font-size: 0.875rem;
		font-weight: 400;
	}
</style>
