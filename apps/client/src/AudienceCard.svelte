<script lang="ts">
	// The card of a player the room put in its audience, in the room's panel under who's in the room,
	// as the production client's: the audience's icon and that they're in it, that they vote in every
	// game and earn their own points, and theirs, as the room last sent them. Then "Move to the
	// players", which takes a free seat where the audience takes them, or raises the player's hand
	// where the host picks, as the room's view says; while the hand is up, that they asked and the
	// host picks, with "Cancel" in the same place, which lowers it; and under it, that the room is
	// full while it has no seat to give, or that nobody is playing. Over it, the host's invitation to
	// the player while it lasts on the server's clock, with "No, thanks" and "Play". A refusal says
	// why, and an ask with no answer offers "Try again". Nothing in it takes the focus as it changes,
	// but a screen reader reads a new invitation as it shows, and a focus left on nothing by a button
	// that went, as an invitation turned down, goes to the card's main button.
	import type { RoomConnection, RoomSnapshot, Timers } from '@partydita/core';
	import { PALETTE } from '@partydita/game-kit/palette';
	import { Button, type I18n } from '@partydita/ui';
	import { untrack } from 'svelte';
	import { fromStore } from 'svelte/store';
	import { createAudienceAsks } from './audienceAsks';
	import { audienceCardOf, readAsInvitationEnds } from './inAudience';

	let {
		i18n,
		connection,
		room,
	}: {
		i18n: I18n;
		/** The stay in the room: what the card asks goes out on it, on its server's clock. */
		connection: Pick<RoomConnection, 'act' | 'clock'>;
		/** The room as the stay has it now, with the player in its audience. */
		room: RoomSnapshot;
	} = $props();

	const id = $props.id();

	// groups and event_seat, from Material Icons' round set (https://fonts.google.com/icons), as the
	// production client draws them: the @material-design-icons/svg package, version 0.14.15, under its
	// license in profile/material-icons-license.txt. Each a 24-unit square, filled. The audience's icon
	// is game-kit's too, copied here so that the entry doesn't take every icon game-kit draws.
	const GROUPS =
		'M12 12.75c1.63 0 3.07.39 4.24.9 1.08.48 1.76 1.56 1.76 2.73V17c0 .55-.45 1-1 1H7c-.55 0-1-.45-1-1v-.61c0-1.18.68-2.26 1.76-2.73 1.17-.52 2.61-.91 4.24-.91zM4 13c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm1.13 1.1c-.37-.06-.74-.1-1.13-.1-.99 0-1.93.21-2.78.58A2.01 2.01 0 0 0 0 16.43V17c0 .55.45 1 1 1h3.5v-1.61c0-.83.23-1.61.63-2.29zM20 13c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm4 3.43c0-.81-.48-1.53-1.22-1.85A6.95 6.95 0 0 0 20 14c-.39 0-.76.04-1.13.1.4.68.63 1.46.63 2.29V18H23c.55 0 1-.45 1-1v-.57zM12 6c1.66 0 3 1.34 3 3s-1.34 3-3 3-3-1.34-3-3 1.34-3 3-3z';
	const SEAT =
		'M5.5 21c.83 0 1.5-.67 1.5-1.5V18h10v1.5c0 .83.67 1.5 1.5 1.5s1.5-.67 1.5-1.5V17c0-1.1-.9-2-2-2H6c-1.1 0-2 .9-2 2v2.5c0 .83.67 1.5 1.5 1.5zM20 10h1c.55 0 1 .45 1 1v1c0 .55-.45 1-1 1h-1c-.55 0-1-.45-1-1v-1c0-.55.45-1 1-1zM3 10h1c.55 0 1 .45 1 1v1c0 .55-.45 1-1 1H3c-.55 0-1-.45-1-1v-1c0-.55.45-1 1-1zm14 3H7V5c0-1.1.9-2 2-2h6c1.1 0 2 .9 2 2v8z';

	// Read again as the invitation stops lasting, on the server's clock.
	let reads = $state(0);
	const card = $derived.by(() => {
		void reads;
		return audienceCardOf(room, connection.clock.now());
	});
	const timers: Timers = {
		setTimeout: (run, ms) => window.setTimeout(run, ms),
		clearTimeout: (timer) => window.clearTimeout(timer),
	};
	$effect(() => readAsInvitationEnds(room, connection.clock, () => (reads += 1), timers));

	const asks = untrack(() => createAudienceAsks((action) => connection.act(action)));
	const asked = fromStore(asks);
	const note = $derived(asked.current.note);

	// What the main button says under it, to a player whose hand is down.
	const why = $derived(
		card === undefined || card.asked
			? undefined
			: card.nobody
				? 'inAudience.nobody'
				: card.full
					? 'inAudience.full'
					: undefined,
	);

	// What says more about the main button, for screen readers.
	const described = $derived(
		card?.asked ? { describedby: `${id}-asked` } : why ? { describedby: `${id}-why` } : {},
	);

	// The card's button that had the focus last, while the focus is in the card.
	let focused: Element | undefined;
	const onfocusin = (event: FocusEvent) => {
		focused = event.target instanceof Element ? event.target : undefined;
	};
	const onfocusout = (event: FocusEvent) => {
		const to = event.relatedTarget;
		const from = focused;
		if (to instanceof Node && event.currentTarget instanceof Node) {
			if (!event.currentTarget.contains(to)) focused = undefined;
			return;
		}
		// To nothing: the player's own doing where the button is still there, which leaves it be.
		queueMicrotask(() => {
			if (from?.isConnected === true && focused === from) focused = undefined;
		});
	};
	// As the card changes, a focus left on nothing by its button that went goes to the main button.
	const keepFocus = (main: HTMLElement) => {
		void card;
		const page = main.ownerDocument;
		if (focused === undefined || focused.isConnected) return;
		if (page.activeElement !== null && page.activeElement !== page.body) return;
		focused = undefined;
		main.querySelector('button')?.focus({ preventScroll: true });
	};
</script>

{#if card}
	<section class="card" aria-labelledby="{id}-title" {onfocusin} {onfocusout}>
		<div class="head">
			<span class="face" style:background={PALETTE.sky} aria-hidden="true">
				<svg viewBox="0 0 24 24"><path d={GROUPS} fill={PALETTE.ink} /></svg>
			</span>
			<h3 id="{id}-title">{i18n.t('inAudience.title')}</h3>
		</div>
		<p class="quiet">{i18n.t('inAudience.vote')}</p>
		<p class="quiet">{i18n.t('inAudience.points', { points: card.points })}</p>
		<!-- There before what it says, so that a screen reader reads an invitation as it shows. -->
		<p class={{ invited: true, said: card.invited }} role="status">
			{#if card.invited}
				<svg viewBox="0 0 24 24" aria-hidden="true"><path d={SEAT} fill={PALETTE.pink} /></svg>
				<span>{i18n.t('inAudience.invited')}</span>
			{/if}
		</p>
		{#if card.invited}
			<div class="choices">
				<Button quiet onclick={asks.decline}>{i18n.t('inAudience.decline')}</Button>
				<Button onclick={asks.accept}>{i18n.t('inAudience.accept')}</Button>
			</div>
		{/if}
		{#if card.asked}
			<p class="asked" id="{id}-asked">{i18n.t('inAudience.asked')}</p>
		{/if}
		<!-- One button for both, so that the focus stays on it as the hand goes up and down. -->
		<div class={{ main: true, asked: card.asked }} {@attach keepFocus}>
			<Button
				quiet={card.asked}
				disabled={!card.asked && card.play === 'none'}
				{...described}
				onclick={() => {
					if (card.asked) asks.lower();
					else if (card.play !== 'none') asks.play(card.play);
				}}
			>
				{#if !card.asked}
					<svg viewBox="0 0 24 24" aria-hidden="true"><path d={SEAT} fill="currentColor" /></svg>
				{/if}
				{i18n.t(card.asked ? 'inAudience.cancel' : 'inAudience.play')}
			</Button>
		</div>
		{#if why}
			<p class="quiet" id="{id}-why">{i18n.t(why)}</p>
		{/if}
		{#if note}
			<div class="note" role="alert">
				<p>{i18n.t(note.kind === 'refused' ? note.text : 'lobby.noAnswer')}</p>
				{#if note.kind === 'unanswered'}
					<Button quiet onclick={asks.retry}>{i18n.t('failure.retry')}</Button>
				{/if}
			</div>
		{/if}
	</section>
{/if}

<style>
	/* Under who's in the room, set apart from the panel's ink by a lighter one, and as short as it
	   can be, so that the plaza stays in view on a phone. */
	.card {
		display: flex;
		flex-direction: column;
		gap: 4px;
		margin: 8px 6px 2px 0;
		padding: 10px 12px 12px;
		border-radius: 12px;
		background: rgb(255 255 255 / 8%);
	}

	.head {
		display: flex;
		align-items: center;
		gap: 10px;
	}

	/* The audience's own face, as a game draws its seat: its icon on the palette's sky. */
	.face {
		display: grid;
		flex: none;
		place-items: center;
		width: 30px;
		height: 30px;
		border-radius: 50%;
	}

	.face svg {
		width: 20px;
		height: 20px;
	}

	h3 {
		margin: 0;
		font-size: 1rem;
		font-weight: 800;
		line-height: 1.2;
	}

	p {
		margin: 0;
		font-size: 0.875rem;
	}

	.quiet {
		opacity: 0.8;
	}

	/* An empty status takes no room. */
	.invited {
		display: none;
	}

	.invited.said {
		display: flex;
		align-items: center;
		gap: 8px;
		margin-top: 6px;
		font-size: 1rem;
		font-weight: 800;
	}

	.invited svg {
		flex: none;
		width: 24px;
		height: 24px;
	}

	/* "No, thanks" and "Play", half the card each. */
	.choices {
		display: flex;
		gap: 8px;
		margin-bottom: 4px;
	}

	/* Each on one line down to a phone 320px wide, "No, gracias" included, so that the card stays
	   short. */
	.choices > :global(button) {
		flex: 1;
		padding: 0 12px;
		white-space: nowrap;
	}

	.asked {
		margin-top: 6px;
		font-weight: 700;
	}

	.main {
		margin-top: 6px;
	}

	/* "Move to the players" takes the card's width, as the production client's, and "Cancel" its
	   own. */
	.main :global(button) {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 8px;
		width: 100%;
	}

	.main.asked :global(button) {
		width: auto;
	}

	.main svg {
		flex: none;
		width: 20px;
		height: 20px;
	}

	.note {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 4px 12px;
		margin-top: 4px;
	}
</style>
