<script lang="ts">
	// The card of a player the room put in its audience, in the room's panel over who's in the room:
	// the audience's eye in a disc and that they're in it, that they vote in every game and earn
	// their own points, and theirs, as the room last sent them, on a chip with a trophy. Then "Move
	// to the players", the primary, which takes a free seat where the audience takes them, or raises
	// the player's hand where the host picks, as the room's view says; while the hand is up and the
	// host picks, that they asked, with "Cancel", a secondary, in the same place, which lowers it;
	// and under it, that the room is full while it has no seat to give, or that nobody is playing.
	// Over it, the host's invitation to the player while it lasts on the server's clock, with "No,
	// thanks" and "Play", the primary, which "Move to the players" then gives way to. A refusal says
	// why, and an ask with no answer offers "Try again". Nothing in it takes the focus as it changes,
	// but a screen reader reads a new invitation as it shows, and a focus left on nothing by a button
	// that went, as an invitation turned down, goes to the card's main button.
	import type { RoomConnection, RoomSnapshot, Timers } from '@partydita/core';
	import { Button, Card, Chip, Icon, type I18n } from '@partydita/ui';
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
	<section aria-labelledby="{id}-title" {onfocusin} {onfocusout}>
		<Card>
			<div class="head">
				<span class="face"><Icon name="eye" /></span>
				<div class="words">
					<h3 id="{id}-title">{i18n.t('inAudience.title')}</h3>
					<p class="quiet">{i18n.t('inAudience.vote')}</p>
				</div>
			</div>
			<span class="points">
				<Chip icon="trophy" text={i18n.t('inAudience.points', { points: card.points })} />
			</span>
			<!-- There before what it says, so that a screen reader reads an invitation as it shows. -->
			<p class={{ invited: true, said: card.invited }} role="status">
				{card.invited ? i18n.t('inAudience.invited') : ''}
			</p>
			{#if card.invited}
				<div class="choices">
					<Button variant="secondary" onclick={asks.decline}>{i18n.t('inAudience.decline')}</Button>
					<Button onclick={asks.accept}>{i18n.t('inAudience.accept')}</Button>
				</div>
			{/if}
			{#if card.asked}
				<p class="asked" id="{id}-asked">{i18n.t('inAudience.asked')}</p>
			{/if}
			<!-- One button for both, so that the focus stays on it as the hand goes up and down. -->
			<div class="main" {@attach keepFocus}>
				<Button
					variant={card.asked || card.invited ? 'secondary' : 'primary'}
					wide={!card.asked}
					icon={card.asked ? undefined : 'play'}
					disabled={!card.asked && card.play === 'none'}
					{...described}
					onclick={() => {
						if (card.asked) asks.lower();
						else if (card.play !== 'none') asks.play(card.play);
					}}
				>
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
						<Button variant="secondary" small onclick={asks.retry}>
							{i18n.t('failure.retry')}
						</Button>
					{/if}
				</div>
			{/if}
		</Card>
	</section>
{/if}

<style>
	p {
		margin: 0;
	}

	/* The audience's eye in a disc of the raised tone, as a notice's icon, beside who they are. */
	.head {
		display: flex;
		align-items: center;
		gap: var(--ui-space-3);
	}

	.face {
		display: grid;
		flex: none;
		place-items: center;
		width: var(--ui-size-round);
		height: var(--ui-size-round);
		border-radius: 50%;
		background: var(--ui-raised);
		color: var(--ui-text);
	}

	.words {
		min-width: 0;
	}

	h3 {
		margin: 0;
		font: var(--ui-text-subheading);
	}

	.quiet {
		color: var(--ui-muted);
		font: var(--ui-text-small);
	}

	.points {
		display: flex;
	}

	/* An empty status takes no room. */
	.invited {
		display: none;
	}

	.invited.said {
		display: block;
		font: var(--ui-text-subheading);
	}

	/* "No, thanks" and "Play", half the card each, on one line down to a phone 320 px wide. */
	.choices {
		display: flex;
		gap: var(--ui-space-2);
	}

	.choices > :global(button) {
		flex: 1;
		padding: 0 var(--ui-space-3);
		white-space: nowrap;
	}

	.asked {
		font: var(--ui-text-subheading);
	}

	/* "Move to the players" takes the card's width, and "Cancel" its own. */
	.main {
		display: flex;
	}

	.note {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--ui-space-1) var(--ui-space-3);
		font: var(--ui-text-body);
	}
</style>
