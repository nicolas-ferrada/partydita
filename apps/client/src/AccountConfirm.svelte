<script lang="ts">
	// Asking to confirm, over the account screen: logging out everywhere, deleting the account, or a
	// new OBS link. A small dialog that asks, says what it means where the question doesn't, and
	// has the button that does it, red for deleting, and "Cancel". It opens with the focus on
	// "Cancel", so that a press meant for something else never confirms, and gives the focus back to
	// what had it. "Cancel", a tap outside, Escape and B cancel it, and only it, but not while its
	// call is on its way. Once a way out is done, the device forgets the session and the screen
	// closes; once the new OBS link is made, the dialog goes. A failure says why in the dialog, or
	// shows as the maintenance screen.
	import type { MessageKey, Session } from '@partydita/core';
	import { Button, FailureNote, type I18n } from '@partydita/ui';
	import { tick } from 'svelte';
	import {
		eraseAccount,
		logOutAll,
		newObsLink,
		type Ended,
		type Failed,
		type NewObsLink,
	} from './account';
	import type { Ending } from './leaveAccount';
	import type { Step } from './maintenance';

	let {
		i18n,
		session,
		ask,
		claimBack,
		onCancel,
		onMade,
		onMaintenance,
	}: {
		i18n: I18n;
		/** Sends the call, and after a way out, forgets the session on this device. */
		session: Pick<Session, 'send' | 'logOut'>;
		/** What it asks to confirm: a way out, or a new OBS link. */
		ask: Ending | 'obsLink';
		/** Takes Back (Escape, B) from the screen while it shows, until the function it returns. */
		claimBack: (onBack: () => void) => () => void;
		onCancel: () => void;
		/** The new OBS link was made. */
		onMade: () => void;
		/** The call met the server's maintenance: its screen's "Try again" runs `step` again. */
		onMaintenance: (step: Step) => void;
	} = $props();

	const ASKS: Readonly<
		Record<
			Ending | 'obsLink',
			{
				readonly act: (session: Pick<Session, 'send' | 'logOut'>) => Promise<Ended | NewObsLink>;
				readonly ask: MessageKey;
				/** What confirming means, where the question doesn't say it. */
				readonly means?: MessageKey;
				readonly confirm: MessageKey;
				readonly busy: MessageKey;
			}
		>
	> = {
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
		obsLink: {
			act: newObsLink,
			ask: 'account.obsLinkConfirm',
			means: 'account.obsLinkMeans',
			confirm: 'account.obsLink',
			busy: 'account.obsLinkMaking',
		},
	};

	const id = $props.id();
	const shown = $derived(ASKS[ask]);
	let busy = $state(false);
	let failure = $state.raw<Extract<Failed, { kind: 'note' }>>();

	const confirm = async (): Promise<void> => {
		if (busy) return;
		busy = true;
		failure = undefined;
		const outcome = await ASKS[ask].act(session);
		busy = false;
		if (outcome.kind === 'maintenance') onMaintenance(confirm);
		else if (outcome.kind === 'note') failure = outcome;
		else if (outcome.kind === 'made') onMade();
		// A way out done, or the account no longer exists: the session is gone, and the screen closes.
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
		aria-describedby={shown.means ? `${id}-means` : undefined}
		aria-busy={busy}
		{@attach open}
	>
		<p id="{id}-ask">{i18n.t(shown.ask)}</p>
		{#if shown.means}
			<p id="{id}-means" class="means">{i18n.t(shown.means)}</p>
		{/if}
		{#if failure}
			<FailureNote {i18n} note={failure} onRetry={() => void confirm()} />
		{/if}
		<div class="buttons">
			<Button
				danger={ask === 'delete'}
				describedby={shown.means ? `${id}-ask ${id}-means` : `${id}-ask`}
				onclick={() => void confirm()}
			>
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
		padding: 16px;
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

	/* Closer to the question it explains than to the buttons. */
	.means {
		margin-top: -8px;
	}

	/* On one line where they fit, and one under the other where they don't. */
	.buttons {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}
</style>
