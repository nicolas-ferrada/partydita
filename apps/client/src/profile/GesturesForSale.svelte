<script lang="ts">
	// The plaza's gestures the shop sells, in "Your character", under its choices: their title and
	// the player's coins, then each gesture by its name, with how the player gets it: theirs already;
	// "Buy for N coins", where their coins pay for it; its price and how many more coins it takes; or
	// how else it's gotten. A purchase hands its holder the shop as the server answered it, says the
	// gesture is the player's and where to make it, and keeps the focus on its row as "Yours" takes
	// the button's place. A refusal says why under them, as any other failure does, or shows as the
	// maintenance screen, and a shop out of date has its holder load it again. Where the shop sells
	// no gesture, nothing shows.
	import type { Session } from '@partydita/core';
	import type { PlazaGesture, Shop } from '@partydita/protocol';
	import { Button, FailureNote, Icon, type I18n } from '@partydita/ui';
	import { tick } from 'svelte';
	import { buy, type Bought } from '../account';
	import { lockWords } from '../characterLocks';
	import type { Step } from '../maintenance';
	import { GESTURE_WORDS } from '../plazaMoments';
	import Coins from './Coins.svelte';
	import { gestureOffers } from './gestureOffers';
	import { coinsOf } from './numbers';

	let {
		i18n,
		session,
		shop,
		onBought,
		onStale,
		onMaintenance,
	}: {
		i18n: I18n;
		/** Buys with it. */
		session: Pick<Session, 'send'>;
		/** The player's coins and what's sold, as the server says: none, nothing to offer. */
		shop: Shop | undefined;
		/**
		 * A gesture is bought: the shop as the server answered it. Told even once this is gone, so that
		 * the gestures' menu, which reads the same shop, lets the player make it.
		 */
		onBought: (shop: Shop) => void;
		/** The shop was out of date, as bought elsewhere: its holder loads it again. */
		onStale: () => void;
		/** A press met the server's maintenance: its screen's "Try again" runs `step` again. */
		onMaintenance: (step: Step) => void;
	} = $props();

	const id = $props.id();
	const offers = $derived(gestureOffers(shop));
	const coins = $derived(coinsOf(i18n, shop?.coins ?? 0));
	// The gesture being bought, and the last one bought, which it says is the player's.
	let buying = $state<PlazaGesture>();
	let bought = $state<PlazaGesture>();
	let refused = $state<Extract<Bought, { kind: 'refused' }>['text']>();
	let failure = $state.raw<Extract<Bought, { kind: 'note' }>>();
	// What the failure's "Try again" runs: the press it came from.
	let again = $state<() => void>(() => {});
	// Gone, a purchase still on its way shows nothing.
	let gone = false;
	$effect(() => () => {
		gone = true;
	});

	const buyGesture = async (gesture: PlazaGesture, item: string): Promise<void> => {
		if (buying !== undefined) return;
		buying = gesture;
		bought = undefined;
		refused = undefined;
		failure = undefined;
		again = () => void buyGesture(gesture, item);
		const answer = await buy(session, item);
		buying = undefined;
		// Bought is bought, here or not: its holder hands the shop on; only what this shows waits.
		if (answer.kind === 'bought') onBought(answer.shop);
		if (gone) return;
		if (answer.kind === 'bought') {
			bought = gesture;
			// Its button gives way to "Yours": the focus stays on its row, rather than fall off the page.
			await tick();
			document.getElementById(`${id}-${gesture}-row`)?.focus();
		} else if (answer.kind === 'stale') onStale();
		else if (answer.kind === 'maintenance') onMaintenance(() => buyGesture(gesture, item));
		else if (answer.kind === 'refused') refused = answer.text;
		else if (answer.kind === 'note') failure = answer;
		// Signed out: the screen closes.
	};
</script>

{#if offers.length > 0}
	<section class="gestures" aria-labelledby="{id}-title" aria-busy={buying !== undefined}>
		<div class="title">
			<h3 id="{id}-title">{i18n.t('moments.gestures')}</h3>
			<Coins text={coins} label={coins} />
		</div>
		<div class="rows">
			{#each offers as offer (offer.gesture)}
				<div
					class="row"
					id="{id}-{offer.gesture}-row"
					role="group"
					aria-labelledby="{id}-{offer.gesture}"
					tabindex="-1"
				>
					<span class="name" id="{id}-{offer.gesture}">{i18n.t(GESTURE_WORDS[offer.gesture])}</span>
					{#if offer.kind === 'yours'}
						<span class="way yours"><Icon name="check" small />{i18n.t('moments.yours')}</span>
					{:else if offer.kind === 'buy'}
						<Button
							variant="secondary"
							small
							busy={buying === offer.gesture}
							onclick={() => void buyGesture(offer.gesture, offer.item)}
						>
							{buying === offer.gesture
								? i18n.t('account.buying')
								: i18n.t('account.buyFor', { count: offer.price })}
						</Button>
					{:else if offer.kind === 'short'}
						<span class="way">
							<Coins text={String(offer.price)} label={coinsOf(i18n, offer.price)} size={14} />
							{offer.missing === 1
								? i18n.t('account.coinsShortOne')
								: i18n.t('account.coinsShort', { count: offer.missing })}
						</span>
					{:else}
						<span class="way"><Icon name="lock" small />{lockWords(i18n, offer.lock)}</span>
					{/if}
				</div>
			{/each}
		</div>
		<p class="bought" role="status">{bought ? i18n.t('moments.bought') : ''}</p>
		{#if refused}
			<p class="refused" role="alert">{i18n.t(refused)}</p>
		{:else if failure}
			<FailureNote {i18n} note={failure} onRetry={again} />
		{/if}
	</section>
{/if}

<style>
	.gestures {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-2);
		min-width: 0;
	}

	p {
		margin: 0;
	}

	/* Its title, as the character's choices are headed, and the player's coins after it. */
	.title {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0 var(--ui-space-3);
		font: var(--ui-text-label);
	}

	h3 {
		margin: 0;
		font: var(--ui-text-subheading);
	}

	.rows {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-2);
	}

	/* Each gesture's name, and how to get it at the far side, under it where the line is short. */
	.row {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--ui-space-1) var(--ui-space-3);
		min-height: var(--ui-size-control-small);
		border-radius: var(--ui-radius-button-small);
	}

	.row:focus {
		outline: var(--ui-size-ring) solid var(--ui-ring);
		outline-offset: var(--ui-size-ring-offset);
	}

	:global(html:not([data-gamepad])) .row:focus:not(:focus-visible) {
		outline: none;
	}

	.name {
		font: var(--ui-text-option);
	}

	.way {
		display: inline-flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--ui-space-1) var(--ui-space-2);
		color: var(--ui-muted);
		font: var(--ui-text-small);
	}

	.yours {
		color: var(--ui-text);
		font: var(--ui-text-label);
	}

	.bought {
		font: var(--ui-text-label);
	}

	.bought:empty {
		margin-top: calc(var(--ui-space-2) * -1);
	}

	.refused {
		color: var(--ui-danger-words);
		font: var(--ui-text-label);
	}
</style>
