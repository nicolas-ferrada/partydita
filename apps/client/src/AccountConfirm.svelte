<script lang="ts">
	// Asking to confirm, over the account screen: logging out everywhere, or deleting the account. A
	// small dialog that asks, with the button that does it, red for deleting, and "Cancel". It opens
	// with the focus on "Cancel", so that a press meant for something else never confirms, and gives
	// the focus back to what had it. "Cancel", a tap outside, Escape and B cancel it, and only it, but
	// not while its call is on its way. Once the call is done, the device forgets the session and the
	// screen closes, and a deletion is told to whoever says it next. A failure says why in the
	// dialog, or shows as the maintenance screen.
	import type { MessageKey, Session } from '@partydita/core';
	import { Button, FailureNote, type I18n } from '@partydita/ui';
	import { tick } from 'svelte';
	import { eraseAccount, logOutAll, type Ended } from './account';
	import type { Ending } from './leaveAccount';
	import type { Step } from './maintenance';

	let {
		i18n,
		session,
		ask,
		claimBack,
		onCancel,
		onDeleted,
		onMaintenance,
	}: {
		i18n: I18n;
		/** Sends the call, and then forgets the session on this device. */
		session: Pick<Session, 'send' | 'logOut'>;
		/** What it asks to confirm. */
		ask: Ending;
		/** Takes Back (Escape, B) from the screen while it shows, until the function it returns. */
		claimBack: (onBack: () => void) => () => void;
		onCancel: () => void;
		/** The account was deleted, and the device forgot its session. */
		onDeleted: () => void;
		/** The call met the server's maintenance: its screen's "Try again" runs `step` again. */
		onMaintenance: (step: Step) => void;
	} = $props();

	const ASKS = {
		everywhere: {
			act: logOutAll,
			ask: 'account.logOutEverywhereConfirm',
			confirm: 'account.logOutEverywhere',
			busy: 'account.loggingOut',
		},
		delete: {
			act: eraseAccount,
			ask: 'account.deleteConfirm',
			confirm: 'account.deleteForGood',
			busy: 'account.deleting',
		},
	} as const satisfies Record<
		Ending,
		{
			readonly act: (session: Pick<Session, 'send' | 'logOut'>) => Promise<Ended>;
			readonly ask: MessageKey;
			readonly confirm: MessageKey;
			readonly busy: MessageKey;
		}
	>;

	const id = $props.id();
	const shown = $derived(ASKS[ask]);
	let busy = $state(false);
	let failure = $state.raw<Extract<Ended, { kind: 'note' }>>();

	const confirm = async (): Promise<void> => {
		if (busy) return;
		busy = true;
		failure = undefined;
		// Read now: forgetting the session closes the screen, this dialog with it, before the call's
		// answer comes back here.
		const ending = ask;
		const deleted = onDeleted;
		const outcome = await ASKS[ending].act(session);
		busy = false;
		if (outcome.kind === 'maintenance') onMaintenance(confirm);
		else if (outcome.kind === 'note') failure = outcome;
		else if (outcome.kind === 'ended' && ending === 'delete') deleted();
		// Done, or the account no longer exists: the session is gone, and the screen closes.
	};

	const cancel = (): void => {
		if (!busy) onCancel();
	};

	const open = (dialog: HTMLElement) => {
		const before = document.activeElement;
		dialog.querySelector<HTMLElement>('.cancel button')?.focus();
		const release = claimBack(cancel);
		return () => {
			release();
			// Once the screen behind is no longer inert, which it is while this shows.
			void tick().then(() => {
				if (before instanceof HTMLElement && before.isConnected) before.focus();
			});
		};
	};
</script>

<div class="layer">
	<!-- Outside the dialog, a tap cancels it. The keyboard and a gamepad cancel it with Escape and B,
	     so this takes no focus. -->
	<button
		type="button"
		class="outside"
		tabindex="-1"
		aria-label={i18n.t('account.cancel')}
		onclick={cancel}
	></button>
	<div
		class="dialog"
		role="alertdialog"
		aria-modal="true"
		aria-labelledby="{id}-ask"
		aria-busy={busy}
		{@attach open}
	>
		<p id="{id}-ask">{i18n.t(shown.ask)}</p>
		{#if failure}
			<FailureNote {i18n} note={failure} onRetry={() => void confirm()} />
		{/if}
		<div class="buttons">
			<Button danger={ask === 'delete'} describedby="{id}-ask" onclick={() => void confirm()}>
				{i18n.t(busy ? shown.busy : shown.confirm)}
			</Button>
			<span class="cancel">
				<Button quiet onclick={cancel}>{i18n.t('account.cancel')}</Button>
			</span>
		</div>
	</div>
</div>

<style>
	/* Over the account screen, which comes before it at the same level, and under the maintenance
	   screen. The dialog sits in the middle of the screen. */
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
	}

	/* On one line where they fit, and one under the other where they don't. */
	.buttons {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}
</style>
