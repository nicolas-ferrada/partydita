<script lang="ts">
	// The account screen's way out, at its bottom, as `leaveOffer` says for this player, as a group
	// of rows: "Switch account" and "Log out", which forget the session on this device with no call,
	// for the entry to sign in on again, or, where the platform signs the player in with its own
	// account, a line over them that says switching accounts is the platform's; "Log out everywhere";
	// and "Delete my account", in danger's words. The last two ask first, in a confirmation the
	// screen shows over itself.
	import type { Session } from '@partydita/core';
	import type { AccountKind } from '@partydita/protocol';
	import { Row, Rows, type I18n } from '@partydita/ui';
	import { leaveOffer, type Ending } from './leaveAccount';

	let {
		i18n,
		session,
		kind,
		entry,
		onAsk,
	}: {
		i18n: I18n;
		/** Forgets the session on this device, which closes the screen. */
		session: Pick<Session, 'logOut'>;
		/** Whether the player is an account or a guest. */
		kind: AccountKind;
		/** Whether the platform has an entry, where a player with no session signs in. */
		entry: boolean;
		/** Asks the player to confirm logging out everywhere, or deleting the account. */
		onAsk: (ending: Ending) => void;
	} = $props();

	const offer = $derived(leaveOffer(kind, entry));
</script>

<div class="leave">
	{#if offer.platformAccount}
		<p class="platform">{i18n.t('account.inActivity')}</p>
	{/if}
	<Rows>
		{#if offer.logOut}
			<!-- Both bring the entry back, where switching signs in with another account. -->
			<Row icon="switch" title={i18n.t('account.switchAccount')} onclick={() => session.logOut()} />
			<Row icon="leave" title={i18n.t('account.logOut')} onclick={() => session.logOut()} />
		{/if}
		{#if offer.everywhere}
			<Row
				icon="devices"
				title={i18n.t('account.logOutEverywhere')}
				haspopup="dialog"
				onclick={() => onAsk('everywhere')}
			/>
		{/if}
		<Row
			icon="trash"
			title={i18n.t('account.delete')}
			danger
			haspopup="dialog"
			onclick={() => onAsk('delete')}
		/>
	</Rows>
</div>

<style>
	.leave {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-2);
	}

	.platform {
		margin: 0;
		color: var(--ui-muted);
		font: var(--ui-text-small);
	}
</style>
