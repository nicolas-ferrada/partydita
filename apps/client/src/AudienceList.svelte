<script lang="ts">
	// The host's list of the room's audience, a sheet over Friends opened from the room's panel, which
	// follows the room as it changes: headed by the audience's eye and its count, with a round Back
	// to the room in Close's place. At its top, the host's room options: the door option, a switch
	// that shows what the room holds, with what it means under it. Then who asked to play, first come
	// first, or that nobody did yet, and the audience's top without them, each a row: their avatar,
	// their name as the room shows it, their points where they have any, "Block", which asks first in
	// a dialog over the list, and "Invite" while no game runs and the room has a seat to give, or else
	// a line that says when the host can. The invitation the room's view names says so until its time
	// is over. A refusal says why, and no answer offers "Try again". The sheet takes the focus as it
	// opens, and the question on "Cancel", so that a press meant for something else never acts; each
	// gives it back to what had it. Back, a tap outside, Escape and B close the list, and while it
	// asks, "Cancel", a tap outside, Escape and B go back to it; but nothing does while an action is
	// on its way. A focus left on nothing by a row that went goes to the list. Kept behind the
	// maintenance screen, the question takes no focus, and once the screen goes, it does.
	import type { RoomConnection, RoomSnapshot } from '@partydita/core';
	import { audienceInviteEndsAt } from '@partydita/protocol';
	import { Avatar, Button, Dialog, Icon, Row, Rows, Sheet, type I18n } from '@partydita/ui';
	import { tick, untrack } from 'svelte';
	import { createSubscriber } from 'svelte/reactivity';
	import { fromStore } from 'svelte/store';
	import {
		busyIn,
		createAudienceList,
		freshInvite,
		invitesNow,
		rowsOf,
		type AudienceRow,
	} from './audienceList';

	let {
		i18n,
		connection,
		claimBack,
		covered = false,
		onClose,
	}: {
		i18n: I18n;
		/** The stay in the room, which sends each action, and says who's in its audience. */
		connection: RoomConnection;
		/** Takes Back (Escape, B) while it shows, until the function it returns. */
		claimBack: (onBack: () => void) => () => void;
		/** Whether the maintenance screen covers it, which then has the focus. */
		covered?: boolean;
		onClose: () => void;
	} = $props();

	const id = $props.id();
	const stay = $derived(fromStore(connection));
	// The room as last seen, so that the list stays as it was while the room opens again, or once
	// the stay is over.
	let seen: RoomSnapshot | undefined;
	const room = $derived.by(() => {
		if ('room' in stay.current) seen = stay.current.room;
		return seen;
	});
	const crowd = $derived(room?.view.audience);
	// Only the host's: one who's no longer the host sees the list with nothing to press.
	const hosting = $derived(room !== undefined && room.view.hostId === room.you);
	const rows = $derived(crowd ? rowsOf(crowd) : { hands: [], top: [] });
	const seats = $derived(room ? invitesNow(room.view) : undefined);
	const list = untrack(() => createAudienceList({ act: (action) => connection.act(action) }));
	const step = fromStore(list);
	const busy = $derived(busyIn(step.current));
	const note = $derived(step.current.kind === 'list' ? step.current.note : undefined);
	const sending = $derived(step.current.kind === 'list' ? step.current.sending : undefined);
	// Blocking someone asks first, in a dialog over the list.
	const asking = $derived(step.current.kind === 'confirm' ? step.current : undefined);

	// The invitation the view names, read again on the server's clock as the view changes, and once
	// its time is over, when it goes.
	const ending = $derived.by(() => {
		const invite = crowd?.invite;
		if (!invite) return undefined;
		const ends = audienceInviteEndsAt(invite);
		return createSubscriber((update) => {
			const now = connection.clock.now();
			if (now === null || now >= ends) return;
			const timer = setTimeout(update, ends - now);
			return () => clearTimeout(timer);
		});
	});
	const invited = $derived.by(() => {
		ending?.();
		return crowd ? freshInvite(crowd, connection.clock.now()) : undefined;
	});

	const close = (): void => {
		if (!busy) onClose();
	};

	// Back goes back to the list from asking, and closes the list otherwise.
	$effect(() =>
		claimBack(() => {
			if (list.step.kind === 'confirm') list.cancel();
			else close();
		}),
	);

	// The question starts with the focus on "Cancel", but not under the maintenance screen, which has
	// it; reading `covered` runs this again as the screen goes, and the focus comes once the dialog is
	// no longer inert, unless the screen gave it back to what had it.
	const focusSafe = (part: HTMLElement) => {
		if (covered) return;
		const safe = part.querySelector<HTMLElement>('.safe button');
		safe?.focus();
		if (safe && document.activeElement !== safe) {
			void tick().then(() => {
				if ((document.activeElement ?? document.body) === document.body) safe.focus();
			});
		}
	};

	// A focus left on nothing as the rows change or the question closes, as when the row it went
	// back to went with a block, goes to the list, so that Tab and the d-pad go on from there: a
	// frame later, once a closing question gave it back to what had it, if that's still there.
	const keepFocus = (part: HTMLElement) => {
		void rows;
		void asking;
		const frame = requestAnimationFrame(() => {
			const page = part.ownerDocument;
			if (covered || (page.activeElement !== null && page.activeElement !== page.body)) return;
			part.focus({ preventScroll: true });
		});
		return () => cancelAnimationFrame(frame);
	};
</script>

{#snippet member(row: AudienceRow, name: string)}
	<li class="row">
		<Avatar id={row.id} nickname={row.name} avatar={row.avatar} size={40} />
		<span class="who">
			<span class="name" id={name}>{row.name}</span>
			{#if row.points > 0}
				<span class="points">
					{row.points === 1 ? i18n.t('kit.point') : i18n.t('kit.points', { count: row.points })}
				</span>
			{/if}
		</span>
		{#if hosting}
			<span class="acts">
				<Button
					variant="secondary"
					small
					describedby={name}
					haspopup="dialog"
					onclick={() => list.block(row.id, row.name)}
				>
					{i18n.t('member.block')}
				</Button>
				{#if seats?.invites}
					<Button small describedby={name} onclick={() => void list.invite(row.id)}>
						{i18n.t(
							sending?.kind === 'invite' && sending.player === row.id
								? 'member.sending'
								: 'roomAudience.invite',
						)}
					</Button>
				{/if}
			</span>
		{/if}
	</li>
{/snippet}

<Sheet
	title={i18n.t('roomAudience.count', { count: crowd?.count ?? 0 })}
	icon="eye"
	back={i18n.t('roomAudience.back')}
	onBack={close}
	close={i18n.t('member.close')}
	{busy}
	covered={covered || asking !== undefined}
	onClose={close}
>
	<div class="list" tabindex="-1" {@attach keepFocus}>
		{#if hosting && crowd}
			<div class="door">
				<Rows>
					<Row
						title={i18n.t('roomAudience.first')}
						on={crowd.first}
						onchange={(on) => void list.setFirst(on)}
						busy={sending?.kind === 'first'}
						describedby="{id}-door"
					/>
				</Rows>
				<p id="{id}-door" class="hint">{i18n.t('roomAudience.firstHint')}</p>
			</div>
		{/if}
		{#if hosting && seats && !seats.invites}
			<p class="seat"><Icon name="clock" />{i18n.t(seats.why)}</p>
		{/if}
		<!-- There before what it says, so that a screen reader reads it as it shows. -->
		<p class={{ invited: true, said: invited !== undefined }} role="status">
			{invited ? i18n.t('roomAudience.invited', { name: invited.name }) : ''}
		</p>
		<section aria-labelledby="{id}-hands">
			<h3 id="{id}-hands">{i18n.t('roomAudience.hands')}</h3>
			{#if rows.hands.length === 0}
				<p class="none">{i18n.t('roomAudience.noHands')}</p>
			{:else}
				<ul class="rows">
					{#each rows.hands as row, index (row.id)}
						{@render member(row, `${id}-hand${index}`)}
					{/each}
				</ul>
			{/if}
		</section>
		{#if rows.top.length > 0}
			<section aria-labelledby="{id}-top">
				<h3 id="{id}-top">{i18n.t('roomAudience.top')}</h3>
				<ul class="rows">
					{#each rows.top as row, index (row.id)}
						{@render member(row, `${id}-top${index}`)}
					{/each}
				</ul>
			</section>
		{/if}
		{#if note}
			<div class="note" role="alert">
				<p>{i18n.t(note.kind === 'refused' ? note.text : 'member.noAnswer')}</p>
				{#if note.kind === 'unanswered'}
					<Button variant="secondary" small onclick={() => void list.retry()}>
						{i18n.t(note.sending ? 'member.sending' : 'failure.retry')}
					</Button>
				{/if}
			</div>
		{/if}
	</div>
</Sheet>

{#if asking}
	<Dialog
		labelledby="{id}-ask"
		describedby="{id}-means"
		close={i18n.t('member.cancel')}
		asks
		{busy}
		onClose={list.cancel}
	>
		<div class="ask" {@attach focusSafe}>
			<h2 id="{id}-ask">{i18n.t('member.blockAsk', { name: asking.name })}</h2>
			<p id="{id}-means" class="means">{i18n.t('member.blockMeans')}</p>
			<div class="buttons">
				<span class="safe">
					<Button variant="secondary" onclick={list.cancel}>{i18n.t('member.cancel')}</Button>
				</span>
				<Button variant="danger" describedby="{id}-means" onclick={() => void list.confirm()}>
					{i18n.t(busy ? 'member.sending' : 'member.block')}
				</Button>
			</div>
		</div>
	</Dialog>
{/if}

<style>
	p {
		margin: 0;
	}

	/* One part under the other, a step apart. It takes the focus only as a row goes from under it,
	   so that Tab goes on from it: no ring. */
	.list {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-5);
	}

	.list:focus {
		outline: none;
	}

	/* The door option's row, and what it means right under its group. */
	.door {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-2);
	}

	.hint,
	.none,
	.points {
		color: var(--ui-muted);
		font: var(--ui-text-small);
	}

	.hint {
		padding: 0 var(--ui-space-4);
	}

	/* When the host can invite, after a clock. */
	.seat {
		display: flex;
		align-items: center;
		gap: var(--ui-space-3);
		font: var(--ui-text-body);
	}

	.seat :global(svg) {
		color: var(--ui-muted);
	}

	/* Empty, it takes no room. */
	.invited {
		display: none;
		font: var(--ui-text-subheading);
	}

	.invited.said {
		display: block;
	}

	section {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-2);
	}

	h3 {
		margin: 0;
		font: var(--ui-text-subheading);
	}

	/* A group of rows, as who's in the room: each one on a row with a thin line under it. */
	.rows {
		margin: 0;
		padding: 0;
		border-radius: var(--ui-radius-group);
		background: var(--ui-surface);
		list-style: none;
	}

	/* Their face, their name over their points, and what the host may do, at the row's end. */
	.row {
		box-sizing: border-box;
		display: flex;
		align-items: center;
		gap: var(--ui-space-3);
		min-height: var(--ui-size-row);
		padding: var(--ui-space-2) var(--ui-space-3) var(--ui-space-2) var(--ui-space-4);
	}

	.row:not(:last-child) {
		border-bottom: var(--ui-size-divider) solid var(--ui-raised);
	}

	.who {
		display: flex;
		flex: 1;
		flex-direction: column;
		min-width: 0;
	}

	.name {
		overflow: hidden;
		font: var(--ui-text-subheading);
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.acts {
		display: flex;
		flex: none;
		gap: var(--ui-space-2);
	}

	/* Narrower than the screens' other small buttons, to leave the name its room. */
	.acts :global(button) {
		padding: 0 var(--ui-space-3);
	}

	.note {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--ui-space-2) var(--ui-space-3);
		font: var(--ui-text-body);
	}

	/* The question over what it means, and its two side by side, each as wide as they share, where
	   they fit, and one under the other where they don't. */
	.ask {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-4);
	}

	.ask h2 {
		margin: 0;
		font: var(--ui-text-heading);
		overflow-wrap: anywhere;
	}

	.means {
		color: var(--ui-muted);
	}

	.buttons {
		display: flex;
		flex-wrap: wrap;
		gap: var(--ui-space-3);
	}

	.buttons > :global(*) {
		flex: 1 1 auto;
	}

	.safe {
		display: flex;
	}

	.safe > :global(button) {
		flex: 1 1 auto;
	}
</style>
