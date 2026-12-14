<script lang="ts">
	// Asking before going to another room, where someone else is in the one the player would leave: a
	// dialog over the whole screen, "Go to the other room?", what it means under it, "You'll leave
	// this one.", and "Stay" and "Go". Inside an Activity, before going to a public room, alone too,
	// it asks "Go to a public room?" and names the nickname the player would play under, "You'll play
	// as Beto", since going shows it to people from other servers, under "You'll leave this one."
	// where someone else is in the room. It opens with the focus on "Stay", so that a press meant for
	// something else never moves the player, and gives the focus back to what had it. "Stay", a tap
	// outside, Escape and B close it.
	import { Button, Dialog, type I18n } from '@partydita/ui';

	let {
		i18n,
		name,
		leaving = true,
		onGo,
		onStay,
	}: {
		i18n: I18n;
		/** The nickname the player would play under, where the question names it. */
		name?: string | undefined;
		/** Whether someone else is in the room the player would leave, which it says. */
		leaving?: boolean;
		/** Goes to the other room, leaving this one. */
		onGo: () => void;
		/** Closes the dialog, in the room. */
		onStay: () => void;
	} = $props();

	const id = $props.id();

	// The safe choice takes the focus first, before the dialog would take it on itself.
	const focusStay = (stay: HTMLElement) => {
		stay.querySelector('button')?.focus();
	};
</script>

<Dialog
	title={i18n.t(name === undefined ? 'room.moveConfirm' : 'room.publicConfirm')}
	describedby="{id}-means"
	close={i18n.t('room.stay')}
	asks
	onClose={onStay}
>
	<div class="means" id="{id}-means">
		{#if leaving}
			<p>{i18n.t('room.moveMeans')}</p>
		{/if}
		{#if name !== undefined}
			<p>{i18n.t('activity.offerAs', { name })}</p>
		{/if}
	</div>
	<div class="buttons">
		<span class="stay" {@attach focusStay}>
			<Button variant="secondary" onclick={onStay}>{i18n.t('room.stay')}</Button>
		</span>
		<Button icon="leave" onclick={onGo}>{i18n.t('room.go')}</Button>
	</div>
</Dialog>

<style>
	/* Its words, one line under the other. */
	.means {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-1);
	}

	p {
		margin: 0;
		color: var(--ui-muted);
		font: var(--ui-text-body);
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
</style>
