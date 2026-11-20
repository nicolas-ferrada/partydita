<script lang="ts">
	// Asking to confirm, over the account screen: logging out everywhere, or deleting the account. A
	// dialog over the whole screen with the question, what it means, the button that does it, in the
	// danger look for deleting, and "Cancel". It opens with the focus on "Cancel", so that a press
	// meant for something else never confirms, and gives the focus back to what had it. "Cancel", a
	// tap outside, Escape and B cancel it, and only it, but not while its call is on its way. Once
	// the call is done, the device forgets the session and the screen closes, and a deletion is told
	// to whoever says it next. A failure says why in the dialog, or shows as the maintenance screen.
	import type { MessageKey, Session } from '@partydita/core';
	import { Button, Dialog, FailureNote, type I18n } from '@partydita/ui';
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
			title: 'account.logOutEverywhereTitle',
			ask: 'account.logOutEverywhereConfirm',
			confirm: 'account.logOutEverywhere',
			busy: 'account.loggingOut',
		},
		delete: {
			act: eraseAccount,
			title: 'account.deleteTitle',
			ask: 'account.deleteConfirm',
			confirm: 'account.deleteForGood',
			busy: 'account.deleting',
		},
	} as const satisfies Record<
		Ending,
		{
			readonly act: (session: Pick<Session, 'send' | 'logOut'>) => Promise<Ended>;
			readonly title: MessageKey;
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

	// The safe choice takes the focus first, before the dialog would take it on itself, and Back
	// cancels while it shows.
	const focusCancel = (safe: HTMLElement) => {
		safe.querySelector('button')?.focus();
		return claimBack(cancel);
	};
</script>

<Dialog
	title={i18n.t(shown.title)}
	describedby="{id}-ask"
	close={i18n.t('account.cancel')}
	asks
	{busy}
	onClose={cancel}
>
	<p id="{id}-ask">{i18n.t(shown.ask)}</p>
	{#if failure}
		<FailureNote {i18n} note={failure} onRetry={() => void confirm()} />
	{/if}
	{#snippet actions()}
		<Button
			variant={ask === 'delete' ? 'danger' : 'primary'}
			describedby="{id}-ask"
			{busy}
			onclick={() => void confirm()}
		>
			{i18n.t(busy ? shown.busy : shown.confirm)}
		</Button>
		<span {@attach focusCancel}>
			<Button variant="secondary" onclick={cancel}>{i18n.t('account.cancel')}</Button>
		</span>
	{/snippet}
</Dialog>

<style>
	p {
		margin: 0;
	}
</style>
