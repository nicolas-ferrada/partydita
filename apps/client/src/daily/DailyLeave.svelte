<script lang="ts">
	// Asking before leaving the Daily Trivia mid-question: a dialog over the whole screen, "Leave the
	// Daily Trivia?", "You can continue later; that question counts as wrong.", with "Leave" and
	// "Stay". It opens with the focus on "Stay", so that a press meant for something else never
	// leaves, and gives the focus back to what had it. "Stay", a tap outside, Escape and B close it,
	// and only it.
	import { Button, Dialog, type I18n } from '@partydita/ui';

	let {
		i18n,
		claimBack,
		onStay,
		onLeave,
	}: {
		i18n: Pick<I18n, 't'>;
		/** Takes Back (Escape, B) from the screen while it shows, until the function it returns. */
		claimBack: (onBack: () => void) => () => void;
		/** Closes the dialog, the question still on screen. */
		onStay: () => void;
		/** Closes the screen. */
		onLeave: () => void;
	} = $props();

	const id = $props.id();

	// The safe choice takes the focus first, before the dialog would take it on itself, and Back
	// stays while it shows.
	const focusStay = (stay: HTMLElement) => {
		stay.querySelector('button')?.focus();
		return claimBack(() => onStay());
	};
</script>

<Dialog
	title={i18n.t('daily.leaveTitle')}
	describedby="{id}-ask"
	close={i18n.t('daily.stay')}
	asks
	onClose={onStay}
>
	<p id="{id}-ask">{i18n.t('daily.leaveAsk')}</p>
	{#snippet actions()}
		<Button describedby="{id}-ask" onclick={onLeave}>{i18n.t('daily.leave')}</Button>
		<span {@attach focusStay}>
			<Button variant="secondary" onclick={onStay}>{i18n.t('daily.stay')}</Button>
		</span>
	{/snippet}
</Dialog>

<style>
	p {
		margin: 0;
	}
</style>
