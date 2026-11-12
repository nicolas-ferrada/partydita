<script lang="ts">
	// A member's menu, a dialog over the whole screen, from their row in the room's panel: who they
	// are, as the room shows them, then their card, and at its foot, for the host, handing them the role,
	// removing them and blocking them, and for anyone, reporting them. The card is asked for as it
	// opens, and scrolls between the two, which stay in view. While it loads, its place says so, and
	// a failure says why there, with "Try again"; the choices work all the while. A member with no
	// card has none, and nothing says so. Each of the host's asks first, a removal or a block while
	// a game runs with them seated saying their points still count, and a report asks why. Done,
	// the host's closes it, and the panel shows what it did; a report says it was sent, a refusal says
	// why, and no answer offers "Try again". A member who's no longer in the room says so. Each step
	// opens with the focus on its safe choice, "Close" or "Cancel", so that a press meant for
	// something else never acts, and the dialog gives the focus back to what had it. "Close",
	// "Cancel", a tap outside, Escape and B close it, but not while an action is on its way. Kept
	// behind the maintenance screen, no step takes the focus, and once the screen goes, the step
	// showing then does.
	import type { MessageKey, RoomConnection } from '@partydita/core';
	import { REPORT_REASONS, type ReportReason, type RoomView } from '@partydita/protocol';
	import { Button, Dialog, FailureNote, MemberFace, type I18n } from '@partydita/ui';
	import { onDestroy, tick, untrack } from 'svelte';
	import { fromStore } from 'svelte/store';
	import type { GameRegistry } from './gameHost/registry';
	import type { MemberCard } from './memberCard';
	import { askFor, busyIn, choicesFor, createMemberMenu, type Choice } from './memberMenu';
	// Only its type: the card's code comes in a chunk of its own as a card shows, never in the entry.
	import type PlayerCard from './profile/PlayerCard.svelte';
	import { membersOf, tagsOf, type Member } from './roomMembers';

	let {
		i18n,
		connection,
		member: memberId,
		games,
		cardOf,
		claimBack,
		covered = false,
		onClose,
	}: {
		i18n: I18n;
		/** The stay in the room, which sends each action, and says who's there. */
		connection: RoomConnection;
		/** The member's id. */
		member: string;
		/** The games this app has, which name those on the card. */
		games: GameRegistry;
		/** Asks for a member's card, and the code that draws it, as the menu opens. */
		cardOf: (member: string) => MemberCard<typeof PlayerCard>;
		/** Takes Back (Escape, B) while it shows, until the function it returns. */
		claimBack: (onBack: () => void) => () => void;
		/** Whether the maintenance screen covers it, which then has the focus. */
		covered?: boolean;
		onClose: () => void;
	} = $props();

	const CHOICES = {
		makeHost: 'member.makeHost',
		remove: 'member.remove',
		block: 'member.block',
		report: 'member.report',
	} as const satisfies Record<Choice, MessageKey>;

	const REASONS = {
		name: 'member.reasonName',
		avatar: 'member.reasonAvatar',
		behavior: 'member.reasonBehavior',
		other: 'member.reasonOther',
	} as const satisfies Record<ReportReason, MessageKey>;

	const id = $props.id();
	const stay = $derived(fromStore(connection));
	const snapshot = $derived('room' in stay.current ? stay.current.room : undefined);
	const members = $derived(snapshot ? membersOf(snapshot) : []);
	const member = $derived(members.find((other) => other.id === memberId));
	// The member as last seen, so that their name stays once they're gone.
	let seen: Member | undefined;
	const shown = $derived.by(() => {
		if (member) seen = member;
		return seen;
	});
	// The room's view as last seen too, so that what a step asks keeps its words while the room
	// opens again.
	let seenView: Pick<RoomView, 'game'> = { game: null };
	const view = $derived.by((): Pick<RoomView, 'game'> => {
		if (snapshot) seenView = snapshot.view;
		return seenView;
	});
	const choices = $derived(member ? choicesFor(members, member) : []);
	// For as long as the dialog shows: one member's, on one stay.
	const menu = untrack(() =>
		createMemberMenu({
			member: memberId,
			act: (action, options) => connection.act(action, options),
			onDone: () => onClose(),
		}),
	);
	const step = fromStore(menu);
	const busy = $derived(busyIn(step.current));
	// Their card, asked for once, for as long as the dialog shows.
	const card = untrack(() => cardOf(memberId));
	const place = fromStore(card);
	onDestroy(() => card.stop());
	// What shows: the step, or that the member is gone while nothing's on its way or answered.
	const screen = $derived(
		member === undefined &&
			(step.current.kind === 'choices' ||
				((step.current.kind === 'confirm' || step.current.kind === 'reasons') && !busy))
			? 'gone'
			: step.current.kind,
	);

	const close = (): void => {
		if (!busy) onClose();
	};

	// Back closes it, while it shows. The dialog gives the focus back to what had it as it closes.
	$effect(() => claimBack(close));

	// Each step starts with the focus on its safe choice, but not under the maintenance screen, which
	// has it: a step that comes there, as when the room's stay ends with maintenance, would take it
	// in the moment before the dialog turns inert, and at any time where the browser has no inert.
	// Reading `covered` runs this again as the screen goes, while the dialog may still be inert for a
	// moment: the focus then comes once it no longer is, unless the screen gave it back to what had
	// it, which may have gone with the step it was on.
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

<Dialog
	labelledby={shown ? `${id}-name` : `${id}-says`}
	describedby={screen === 'choices' ? undefined : `${id}-says`}
	close={i18n.t('member.close')}
	{busy}
	onClose={close}
>
	{#if shown}
		{@const tags = tagsOf(shown)}
		<div class="who">
			<MemberFace member={shown} size={48} label={i18n.t('avatar.label', { name: shown.name })} />
			<div>
				<h2 id="{id}-name">{shown.name}</h2>
				{#if tags.length > 0}
					<p class="tags">{tags.map((tag) => i18n.t(tag)).join(' · ')}</p>
				{/if}
			</div>
		</div>
		{#if place.current.kind !== 'none'}
			<div
				class={{ card: true, shown: place.current.kind === 'shown' }}
				aria-busy={place.current.kind === 'loading'}
			>
				{#if place.current.kind === 'shown'}
					{@const View = place.current.view}
					<View {i18n} {games} card={place.current.card} />
				{:else if place.current.kind === 'failed'}
					<FailureNote {i18n} note={place.current.note} onRetry={card.retry} />
				{:else}
					<p role="status">{i18n.t('profile.cardLoading')}</p>
				{/if}
			</div>
		{/if}
		{#key screen}
			<div class="step" {@attach focusSafe}>
				{#if screen === 'gone'}
					<p id="{id}-says">{i18n.t('member.gone')}</p>
				{:else if step.current.kind === 'confirm'}
					<p id="{id}-says">
						{i18n.t(askFor(step.current.action, view, shown), { name: shown.name })}
					</p>
				{:else if step.current.kind === 'reasons'}
					<p id="{id}-says">{i18n.t('member.reportWhy', { name: shown.name })}</p>
				{:else if step.current.kind === 'reported'}
					<p id="{id}-says">{i18n.t('member.reported')}</p>
				{:else if step.current.kind === 'refused'}
					<p id="{id}-says">{i18n.t(step.current.text)}</p>
				{:else if step.current.kind === 'unanswered'}
					<p id="{id}-says">{i18n.t('member.noAnswer')}</p>
				{/if}
				<div class="buttons">
					{#if screen === 'choices'}
						{#each choices as choice (choice)}
							<Button
								variant={choice === 'block' ? 'danger' : 'secondary'}
								onclick={() => menu.choose(choice)}
							>
								{i18n.t(CHOICES[choice])}
							</Button>
						{/each}
					{:else if screen === 'confirm' && step.current.kind === 'confirm'}
						<Button
							variant={step.current.action === 'block' ? 'danger' : 'primary'}
							describedby="{id}-says"
							onclick={() => void menu.confirm()}
						>
							{i18n.t(busy ? 'member.sending' : CHOICES[step.current.action])}
						</Button>
					{:else if screen === 'reasons' && step.current.kind === 'reasons'}
						{@const sending = step.current.sending}
						{#each REPORT_REASONS as reason (reason)}
							<Button variant="secondary" onclick={() => void menu.report(reason)}>
								{i18n.t(sending === reason ? 'member.sending' : REASONS[reason])}
							</Button>
						{/each}
					{:else if screen === 'unanswered'}
						<Button onclick={() => void menu.retry()}>
							{i18n.t(busy ? 'member.sending' : 'failure.retry')}
						</Button>
					{/if}
					<span class="safe">
						<Button variant="secondary" onclick={close}>
							{i18n.t(
								screen === 'confirm' || screen === 'reasons' ? 'member.cancel' : 'member.close',
							)}
						</Button>
					</span>
				</div>
			</div>
		{/key}
	{:else}
		<!-- Gone before the room showed them: there's no one to name. -->
		<p id="{id}-says">{i18n.t('member.gone')}</p>
		<span class="safe" {@attach focusSafe}>
			<Button variant="secondary" onclick={close}>{i18n.t('member.close')}</Button>
		</span>
	{/if}
</Dialog>

<style>
	p {
		margin: 0;
	}

	/* Who they are on top and the choices at the foot, each as tall as it needs, and the card between
	   them, which scrolls in what's left. Where so little is left that the card wouldn't show, as on a
	   phone turned sideways, the whole dialog scrolls instead. */
	.who {
		display: flex;
		flex: none;
		align-items: center;
		gap: var(--ui-space-3);
		min-width: 0;
	}

	/* A tile the focus scrolls to, coming down, leaves some of what's under it in view: the next
	   row, or the last group, whose tiles may have nothing to press. */
	.card {
		flex: 0 1 auto;
		min-height: 0;
		overflow-y: auto;
		overscroll-behavior: contain;
		scroll-padding-block: var(--ui-space-2) 25%;
	}

	.card.shown {
		min-height: 120px;
	}

	.card > p {
		color: var(--ui-muted);
	}

	.who > div {
		min-width: 0;
	}

	h2 {
		margin: 0;
		overflow: hidden;
		font: var(--ui-text-heading);
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.tags {
		color: var(--ui-muted);
		font: var(--ui-text-small);
	}

	.step {
		display: flex;
		flex: none;
		flex-direction: column;
		gap: var(--ui-space-4);
	}

	.step > p {
		font: var(--ui-text-subheading);
	}

	/* One under the other, as wide as the dialog, with the safe choice last. */
	.buttons {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-2);
	}

	.safe {
		display: flex;
		flex-direction: column;
	}

	.buttons :global(button) {
		width: 100%;
	}
</style>
