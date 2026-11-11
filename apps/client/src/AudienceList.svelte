<script lang="ts">
	// The host's list of the room's audience, a dialog over the screen opened from the room's panel,
	// which follows the room as it changes. At its top, the host's room options: the door option, a
	// switch that shows what the room holds, with what it means. Then who asked to play, first come
	// first, or that nobody did yet, and the audience's top without them: each one's avatar, their
	// name as the room shows it, their points where they have any, "Block", which asks first, and
	// "Invite" while no game runs and the room has a seat to give, or else a line that says when the
	// host can. The invitation the room's view names says so until its time is over. A refusal says
	// why, and no answer offers "Try again". It opens with the focus on "Close", and asking, on
	// "Cancel", so that a press meant for something else never acts, and gives the focus back to what
	// had it. "Close", a tap outside, Escape and B close it, and while it asks, "Cancel", Escape and B
	// go back to the list; but nothing does while an action is on its way. Kept behind the
	// maintenance screen, it takes no focus, and once the screen goes, the step showing then does.
	import type { RoomConnection, RoomSnapshot } from '@partydita/core';
	import { audienceInviteEndsAt } from '@partydita/protocol';
	import { Avatar, Button, type I18n } from '@partydita/ui';
	import { tick, untrack } from 'svelte';
	import { createSubscriber } from 'svelte/reactivity';
	import { fromStore } from 'svelte/store';
	import AudienceIcon from './AudienceIcon.svelte';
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
	const back = (): void => {
		if (list.step.kind === 'confirm') list.cancel();
		else close();
	};

	// What had the focus as the list opened, to give it back as it closes: read before any step
	// takes it, which a step's own attachment does before the dialog's.
	const before = document.activeElement;

	const open = () => {
		const release = claimBack(back);
		return () => {
			release();
			// Once the screen behind is no longer inert, which it is while this shows.
			void tick().then(() => {
				if (before instanceof HTMLElement && before.isConnected) before.focus();
			});
		};
	};

	// Each step starts with the focus on its safe choice, but not under the maintenance screen,
	// which has it; reading `covered` runs this again as the screen goes, and the focus comes once
	// the dialog is no longer inert, unless the screen gave it back to what had it.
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
</script>

{#snippet member(row: AudienceRow, name: string)}
	<li class="row">
		<Avatar id={row.id} nickname={row.name} avatar={row.avatar} size={32} />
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
				<Button quiet describedby={name} onclick={() => list.block(row.id, row.name)}>
					{i18n.t('member.block')}
				</Button>
				{#if seats?.invites}
					<Button describedby={name} onclick={() => void list.invite(row.id)}>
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

<div class="layer">
	<!-- Outside the dialog, a tap closes it. The keyboard and a gamepad close it with Escape and B, so
	     this takes no focus. -->
	<button
		type="button"
		class="outside"
		tabindex="-1"
		aria-label={i18n.t('member.close')}
		onclick={close}
	></button>
	<div
		class="dialog"
		role="dialog"
		aria-modal="true"
		aria-labelledby="{id}-title"
		aria-describedby={step.current.kind === 'confirm' ? `${id}-ask` : undefined}
		aria-busy={busy}
		{@attach open}
	>
		<div class="head">
			<span class="face"><AudienceIcon size={26} /></span>
			<h2 id="{id}-title">{i18n.t('roomAudience.count', { count: crowd?.count ?? 0 })}</h2>
		</div>
		{#key step.current.kind}
			<div class={{ step: true, asking: step.current.kind === 'confirm' }} {@attach focusSafe}>
				{#if step.current.kind === 'confirm'}
					<p id="{id}-ask" class="ask">
						{i18n.t('member.blockConfirm', { name: step.current.name })}
					</p>
					<div class="buttons">
						<Button danger describedby="{id}-ask" onclick={() => void list.confirm()}>
							{i18n.t(busy ? 'member.sending' : 'member.block')}
						</Button>
						<span class="safe">
							<Button quiet onclick={list.cancel}>{i18n.t('member.cancel')}</Button>
						</span>
					</div>
				{:else}
					<div class="body">
						{#if hosting && crowd}
							<div class="door">
								<button
									type="button"
									class="switch"
									role="switch"
									aria-checked={crowd.first}
									aria-describedby="{id}-door"
									aria-busy={sending?.kind === 'first'}
									onclick={() => void list.setFirst(!crowd.first)}
								>
									<span class="label">{i18n.t('roomAudience.first')}</span>
									<span class="track" aria-hidden="true"><span class="knob"></span></span>
								</button>
								<p id="{id}-door" class="hint">{i18n.t('roomAudience.firstHint')}</p>
							</div>
						{/if}
						{#if hosting && seats && !seats.invites}
							<p class="seat">{i18n.t(seats.why)}</p>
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
								<ul>
									{#each rows.hands as row, index (row.id)}
										{@render member(row, `${id}-hand${index}`)}
									{/each}
								</ul>
							{/if}
						</section>
						{#if rows.top.length > 0}
							<section aria-labelledby="{id}-top">
								<h3 id="{id}-top">{i18n.t('roomAudience.top')}</h3>
								<ul>
									{#each rows.top as row, index (row.id)}
										{@render member(row, `${id}-top${index}`)}
									{/each}
								</ul>
							</section>
						{/if}
					</div>
					<div class="foot">
						{#if note}
							<div class="note" role="alert">
								<p>{i18n.t(note.kind === 'refused' ? note.text : 'member.noAnswer')}</p>
								{#if note.kind === 'unanswered'}
									<Button quiet onclick={() => void list.retry()}>
										{i18n.t(note.sending ? 'member.sending' : 'failure.retry')}
									</Button>
								{/if}
							</div>
						{/if}
						<span class="safe">
							<Button quiet onclick={close}>{i18n.t('member.close')}</Button>
						</span>
					</div>
				{/if}
			</div>
		{/key}
	</div>
</div>

<style>
	/* Over the plaza, the screen's bar and its panels, and under the maintenance screen, as a
	   member's menu. The dialog sits in the middle of the screen. */
	.layer {
		position: fixed;
		z-index: 6;
		inset: 0;
		box-sizing: border-box;
		display: flex;
		align-items: center;
		justify-content: center;
		padding: calc(16px + env(safe-area-inset-top)) calc(16px + env(safe-area-inset-right))
			calc(16px + env(safe-area-inset-bottom)) calc(16px + env(safe-area-inset-left));
	}

	.outside {
		position: absolute;
		inset: 0;
		padding: 0;
		border: 0;
		background: rgb(0 0 0 / 40%);
		cursor: default;
		-webkit-tap-highlight-color: transparent;
	}

	/* Its title on top and "Close" at the foot, each as tall as it needs, and the list between them,
	   which scrolls in what's left. */
	.dialog {
		position: relative;
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		gap: 16px;
		width: 100%;
		max-width: 400px;
		max-height: 100%;
		overflow-y: auto;
		padding: 16px;
		border-radius: 16px;
		background: rgb(48 36 98);
		color: #fff;
		box-shadow: 0 8px 24px rgb(0 0 0 / 50%);
	}

	p {
		margin: 0;
	}

	.head {
		display: flex;
		flex: none;
		align-items: center;
		gap: 12px;
		min-width: 0;
	}

	/* The audience's face, as big as a member's in their menu. */
	.face {
		display: grid;
		flex: none;
		place-items: center;
		width: 48px;
		height: 48px;
		border-radius: 50%;
		background: rgb(255 255 255 / 12%);
	}

	h2 {
		margin: 0;
		overflow: hidden;
		font-size: 1.25rem;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.step {
		display: flex;
		flex: 0 1 auto;
		flex-direction: column;
		gap: 16px;
		min-height: 0;
	}

	.step.asking {
		flex: none;
	}

	.ask {
		font-weight: 600;
	}

	/* A row the focus scrolls to, coming down, leaves some of what's under it in view. */
	.body {
		display: flex;
		flex-direction: column;
		gap: 16px;
		min-height: 0;
		overflow-y: auto;
		overscroll-behavior: contain;
		scroll-padding-block: 8px 25%;
	}

	/* The door option: its words, and the switch at their end, finger-sized as one press; and under
	   them, what it means. */
	.switch {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		box-sizing: border-box;
		width: 100%;
		min-height: 44px;
		padding: 4px 4px 4px 12px;
		border: 0;
		border-radius: 12px;
		background: rgb(255 255 255 / 8%);
		color: inherit;
		font: inherit;
		font-weight: 600;
		text-align: start;
		cursor: pointer;
		/* No double-tap zoom, so a tap acts at once. */
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	@media (hover: hover) {
		.switch:hover {
			background: rgb(255 255 255 / 16%);
		}
	}

	.switch:focus {
		outline: 3px solid #0b62d6;
		outline-offset: 2px;
	}

	/* A click or a tap shows no ring, and the keyboard and a gamepad do, as on every button. */
	:global(html:not([data-gamepad])) .switch:focus:not(:focus-visible) {
		outline: none;
	}

	/* Off: a hollow track, the knob at its start. On: filled, the knob at its end. */
	.track {
		position: relative;
		flex: none;
		box-sizing: border-box;
		width: 44px;
		height: 26px;
		border: 2px solid rgb(255 255 255 / 70%);
		border-radius: 999px;
		transition: background-color 0.15s ease-out;
	}

	.knob {
		position: absolute;
		top: 3px;
		left: 3px;
		width: 16px;
		height: 16px;
		border-radius: 50%;
		background: rgb(255 255 255 / 70%);
		transition: transform 0.15s ease-out;
	}

	.switch[aria-checked='true'] .track {
		border-color: #5b3cc4;
		background: #5b3cc4;
	}

	.switch[aria-checked='true'] .knob {
		background: #fff;
		transform: translateX(18px);
	}

	/* While the room hasn't answered, the switch still shows what it holds, a little dimmed. */
	.switch[aria-busy='true'] .track {
		opacity: 0.6;
	}

	@media (prefers-reduced-motion: reduce) {
		.track,
		.knob {
			transition: none;
		}
	}

	.hint {
		margin: 6px 12px 0;
		font-size: 0.875rem;
		opacity: 0.8;
	}

	.seat {
		font-size: 0.875rem;
		font-weight: 600;
	}

	/* Empty, it takes no room. */
	.invited {
		display: none;
		font-weight: 600;
	}

	.invited.said {
		display: block;
	}

	h3 {
		margin: 0 0 6px;
		font-size: 0.875rem;
		font-weight: 600;
		opacity: 0.8;
	}

	.none {
		opacity: 0.8;
	}

	ul {
		display: flex;
		flex-direction: column;
		gap: 6px;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	/* Their face, their name over their points, and what the host may do, at the row's end. */
	.row {
		display: flex;
		align-items: center;
		gap: 8px;
		min-height: 44px;
	}

	.who {
		display: flex;
		flex: 1;
		flex-direction: column;
		min-width: 0;
		line-height: 1.2;
	}

	.name {
		overflow: hidden;
		font-weight: 600;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.points {
		font-size: 0.75rem;
		opacity: 0.8;
	}

	.acts {
		display: flex;
		flex: none;
		gap: 6px;
	}

	/* Narrower than the screens' other buttons, to leave the name its room. */
	.acts :global(button) {
		padding: 0 12px;
	}

	.foot {
		display: flex;
		flex: none;
		flex-direction: column;
		gap: 8px;
	}

	.note {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 4px 12px;
		font-size: 0.875rem;
	}

	.note p {
		font-weight: 600;
	}

	/* One under the other, as wide as the dialog, with the safe choice last. */
	.buttons {
		display: flex;
		flex-direction: column;
		gap: 8px;
	}

	.safe {
		display: flex;
		flex-direction: column;
	}

	.buttons :global(button),
	.safe :global(button) {
		width: 100%;
	}
</style>
