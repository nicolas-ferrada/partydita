<script lang="ts">
	// Asking before going to another room, where someone else is in the one the player would leave: a
	// dialog over the whole screen, "Go to the other room?", what it means under it, "You'll leave
	// this one.", and "Stay" and "Go". It opens with the focus on "Stay", so that a press meant for
	// something else never moves the player, and gives the focus back to what had it. "Stay", a tap
	// outside, Escape and B close it.
	import { Button, Dialog, type I18n } from '@partydita/ui';

	let {
		i18n,
		onGo,
		onStay,
	}: {
		i18n: I18n;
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
	title={i18n.t('room.moveConfirm')}
	describedby="{id}-means"
	close={i18n.t('room.stay')}
	asks
	onClose={onStay}
>
	<p id="{id}-means">{i18n.t('room.moveMeans')}</p>
	<div class="buttons">
		<span class="stay" {@attach focusStay}>
			<Button variant="secondary" onclick={onStay}>{i18n.t('room.stay')}</Button>
		</span>
		<Button icon="leave" onclick={onGo}>{i18n.t('room.go')}</Button>
	</div>
</Dialog>

<style>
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
