<script lang="ts">
	// The account screen's way out, at its bottom, as `leaveOffer` says for this player: "Switch
	// account" and "Log out", which forget the session on this device with no call, for the entry to
	// sign in on again, or, where the platform signs the player in with its own account, a line that
	// says switching accounts is the platform's; "Log out everywhere"; and "Delete my account". The
	// last two ask first, in a confirmation the screen shows over itself.
	import type { Session } from '@partydita/core';
	import type { AccountKind } from '@partydita/protocol';
	import { Button, type I18n } from '@partydita/ui';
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
	{#if offer.logOut}
		<!-- Both bring the entry back, where switching signs in with another account. -->
		<Button quiet onclick={() => session.logOut()}>{i18n.t('account.switchAccount')}</Button>
		<Button quiet onclick={() => session.logOut()}>{i18n.t('account.logOut')}</Button>
	{:else if offer.platformAccount}
		<p class="platform">{i18n.t('account.inActivity')}</p>
	{/if}
	{#if offer.everywhere}
		<Button quiet onclick={() => onAsk('everywhere')}>{i18n.t('account.logOutEverywhere')}</Button>
	{/if}
	<Button quiet onclick={() => onAsk('delete')}>{i18n.t('account.delete')}</Button>
</div>

<style>
	/* Apart from the account's own sections, along a line, and on as many rows as a phone needs. */
	.leave {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		padding-top: 16px;
		border-top: 1px solid rgb(255 255 255 / 20%);
	}

	/* A row of its own, over the buttons. */
	.platform {
		flex-basis: 100%;
		margin: 0;
		opacity: 0.8;
	}
</style>
