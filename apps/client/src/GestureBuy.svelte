<script lang="ts">
	// Under the plaza's gestures, for a gesture the player pressed that the shop sells: "Buy for N
	// coins" where their coins pay for it, whose one press buys it, then makes it, and the sheet
	// closes; else how many more coins it takes. A refused purchase says why, as any other failure
	// does, or shows as the maintenance screen; should the button go while it has the focus, as with
	// a shop that came again, the focus goes to the sheet, which Tab and the d-pad go on from. In the
	// room's parts, which every room fetches, rather than the entry.
	import type { PlazaGesture } from '@partydita/protocol';
	import { Button, FailureNote, type I18n } from '@partydita/ui';
	import type { Bought } from './account';
	import type { GestureLock } from './gestureLock';
	import type { Step } from './maintenance';

	let {
		i18n,
		gesture,
		offer,
		onBuy,
		onGesture,
		onMaintenance,
	}: {
		i18n: I18n;
		/** The gesture the player pressed. */
		gesture: PlazaGesture;
		/** What buying it asks for, its price, and how many more coins it takes. */
		offer: Extract<GestureLock, { kind: 'sold' }>;
		/** Buys a gesture with the player's coins, the shop changing with what the server answers. */
		onBuy: (item: string) => Promise<Bought>;
		/** Bought: it makes the gesture, and the sheet closes. */
		onGesture: (gesture: PlazaGesture) => void;
		/** A purchase met the server's maintenance: its screen's "Try again" runs `step` again. */
		onMaintenance: (step: Step) => void;
	} = $props();

	let buying = $state(false);
	// What the last purchase came to, for the gesture it was of.
	let outcome = $state.raw<{
		readonly gesture: PlazaGesture;
		readonly answer: Extract<Bought, { kind: 'refused' } | { kind: 'note' }>;
	}>();
	const failed = $derived(outcome?.gesture === gesture ? outcome.answer : undefined);
	// What the failure's "Try again" runs: the purchase it came from.
	let again = $state<() => void>(() => {});
	// Whether "Buy" had the focus as it was pressed.
	let holding = false;
	// Gone, a purchase still on its way makes nothing.
	let gone = false;
	$effect(() => () => {
		gone = true;
	});

	const buy = async (bought: PlazaGesture, item: string): Promise<void> => {
		if (buying) return;
		buying = true;
		outcome = undefined;
		again = () => void buy(bought, item);
		holding = document.activeElement?.closest('.buy') != null;
		const answer = await onBuy(item);
		buying = false;
		// Bought, it's made and the sheet closes, even with this gone: the shop the purchase left,
		// which says the gesture is the player's now, takes "Buy" away before the answer comes here.
		if (answer.kind === 'bought') return onGesture(bought);
		if (gone) return;
		if (answer.kind === 'maintenance') onMaintenance(() => buy(bought, item));
		else if (answer.kind === 'refused' || answer.kind === 'note') {
			outcome = { gesture: bought, answer };
		}
		// Out of date: the shop comes again, and what it says then shows. Signed out: the sheet closes.
	};

	// A focus left on nothing as the offer changes, or as this goes, goes to the sheet, a frame later:
	// only where "Buy" had it, since a tap leaves the focus on nothing where the browser doesn't focus
	// a button. The sheet itself, as it closes after a purchase, is gone by then.
	const keepFocus = (part: HTMLElement) => {
		void offer;
		const sheet = part.closest<HTMLElement>('[role="dialog"]');
		const page = part.ownerDocument;
		const refocus = () => {
			if (!holding || (page.activeElement !== null && page.activeElement !== page.body)) return;
			if (sheet?.isConnected) sheet.focus({ preventScroll: true });
		};
		const frame = requestAnimationFrame(refocus);
		return () => {
			cancelAnimationFrame(frame);
			requestAnimationFrame(refocus);
		};
	};
</script>

<span class="buy" {@attach keepFocus}>
	{#if offer.missing > 0}
		{offer.missing === 1
			? i18n.t('account.coinsShortOne')
			: i18n.t('account.coinsShort', { count: offer.missing })}
	{:else}
		<Button small busy={buying} onclick={() => void buy(gesture, offer.item)}>
			{i18n.t(buying ? 'account.buying' : 'account.buyFor', { count: offer.price })}
		</Button>
	{/if}
</span>
{#if failed}
	<div class="failed">
		{#if failed.kind === 'refused'}
			<p role="alert">{i18n.t(failed.text)}</p>
		{:else}
			<FailureNote {i18n} note={failed} onRetry={again} />
		{/if}
	</div>
{/if}

<style>
	/* On a line of its own, under the coins and the button. */
	.failed {
		flex-basis: 100%;
	}

	p {
		margin: 0;
		color: var(--ui-danger-words);
		font: var(--ui-text-label);
	}
</style>
