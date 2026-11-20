<script lang="ts">
	// A member's card, a sheet from their row in the room's panel: who they are, as the room shows
	// them, with their avatar and their rank's ring, the host's crown and what they are in words; for
	// the host, under it, handing them the role, removing them, blocking them and reporting them, a
	// row each; then their card; and for anyone else, at its foot, "Report". The card is asked for as
	// it opens. While it loads, its place says so, and shows its shape where that lasts, where the
	// card then fades in; a failure says why there, with "Try again", or that a new version is ready,
	// with the platform's relaunch, where a newer build took its code away; the choices work all the
	// while. A member with no card has none, and nothing says so. Each of the
	// host's asks first in a dialog over the card, who over the question and what it means, a
	// removal or a block while a game runs with them seated saying their points still count, its
	// action in danger's look where it can't be undone; and a report asks why. Done, the host's
	// closes the card, and the panel shows what it did; a report says it was sent, a refusal says
	// why, and no answer offers "Try again", each in the dialog. A member who's no longer in the room
	// says so on the card. Each dialog opens with the focus on its safe choice, "Cancel" or "Close",
	// so that a press meant for something else never acts, and closing it comes back to the card.
	// "Close", a tap outside, Escape and B close the dialog first, then the card, but not while an
	// action is on its way. Kept behind the maintenance screen, no dialog takes the focus, and once
	// the screen goes, the one showing then does. While the card's achievements show in its place,
	// under who they are, the choices wait, and a round Back in Close's place, as Escape and B, goes
	// back to the card.
	import type { MessageKey, Platform, RoomConnection } from '@partydita/core';
	import { REPORT_REASONS, type ReportReason, type RoomView } from '@partydita/protocol';
	import {
		Avatar,
		Button,
		ChunkFailureNote,
		Dialog,
		FailureNote,
		Icon,
		Row,
		Rows,
		Sheet,
		Skeleton,
		Wait,
		type I18n,
		type IconName,
	} from '@partydita/ui';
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
		relaunch,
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
		/** The platform's way to leave this version for the newer one, where the card's code is gone. */
		relaunch: Platform['relaunch'];
		onClose: () => void;
	} = $props();

	const CHOICES = {
		makeHost: 'member.makeHost',
		remove: 'member.remove',
		block: 'member.block',
		report: 'member.report',
	} as const satisfies Record<Choice, MessageKey>;

	const ICONS = {
		makeHost: 'crown',
		remove: 'leave',
		block: 'lock',
		report: 'report',
	} as const satisfies Record<Choice, IconName>;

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
	// The room's view as last seen too, so that what a question asks keeps its words while the room
	// opens again.
	let seenView: Pick<RoomView, 'game'> = { game: null };
	const view = $derived.by((): Pick<RoomView, 'game'> => {
		if (snapshot) seenView = snapshot.view;
		return seenView;
	});
	const choices = $derived(member ? choicesFor(members, member) : []);
	// For as long as the card shows: one member's, on one stay.
	const menu = untrack(() =>
		createMemberMenu({
			member: memberId,
			act: (action, options) => connection.act(action, options),
			onDone: () => onClose(),
		}),
	);
	const step = fromStore(menu);
	const busy = $derived(busyIn(step.current));
	// Their card, asked for once, for as long as the sheet shows.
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
	// A question, or what an action came to, shows in a dialog over the card.
	const asking = $derived(shown !== undefined && screen !== 'choices' && screen !== 'gone');
	// The way back from the card's achievements while they show in its place: the sheet's Back.
	let achievementsBack = $state.raw<() => void>();

	const close = (): void => {
		if (!busy) onClose();
	};

	// Back closes the dialog over the card first, then the card. Each gives the focus back to what
	// had it as it closes.
	$effect(() =>
		claimBack(() => {
			if (asking) menu.back();
			else close();
		}),
	);

	// Each dialog starts with the focus on its safe choice, but not under the maintenance screen,
	// which has it: a dialog that comes there, as when the room's stay ends with maintenance, would
	// take it in the moment before it turns inert, and at any time where the browser has no inert.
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

<!-- Their avatar with their rank's ring, faded while they're away, their name with the host's crown
     after it, and what they are in words under it: on the card as its heading, and over a question. -->
{#snippet who(them: Member, size: number, heading: boolean)}
	{@const tags = tagsOf(them)}
	<div class="who">
		<span class={{ face: true, away: them.away }}>
			<Avatar id={them.id} nickname={them.name} avatar={them.avatar} {size} />
		</span>
		<div class="words">
			<svelte:element this={heading ? 'h2' : 'p'} class="name">
				<span class="cut">{them.name}</span>
				{#if them.host}
					<span class="crown"><Icon name="crown" small /></span>
				{/if}
			</svelte:element>
			{#if tags.length > 0}
				<p class="tags">{tags.map((tag) => i18n.t(tag)).join(' · ')}</p>
			{/if}
		</div>
	</div>
{/snippet}

{#snippet head()}
	{#if shown}
		{@render who(shown, 56, true)}
	{/if}
{/snippet}

<Sheet
	title={shown?.name ?? i18n.t('member.gone')}
	head={shown ? head : undefined}
	close={i18n.t('member.close')}
	back={achievementsBack && i18n.t('achievements.backToCard')}
	onBack={achievementsBack}
	covered={covered || asking}
	onClose={close}
>
	<!-- The host's choices under who they are, over the card: so that they're in view as it opens. -->
	{#if shown && screen === 'gone'}
		<p class="gone" role="status">{i18n.t('member.gone')}</p>
	{:else if choices.length > 1 && !achievementsBack}
		<Rows>
			{#each choices as choice (choice)}
				<Row
					title={i18n.t(CHOICES[choice])}
					icon={ICONS[choice]}
					danger={choice === 'block'}
					opens
					haspopup="dialog"
					onclick={() => menu.choose(choice)}
				/>
			{/each}
		</Rows>
	{/if}
	{#if shown && place.current.kind !== 'none'}
		<div class="card" aria-busy={place.current.kind === 'loading'}>
			{#if place.current.kind === 'failed'}
				<FailureNote {i18n} note={place.current.note} onRetry={card.retry} />
			{:else if place.current.kind === 'outdated'}
				<ChunkFailureNote {i18n} failed="outdated" {relaunch} onRetry={card.retry} />
			{:else}
				<Wait
					value={place.current.kind === 'shown' ? place.current : undefined}
					label={i18n.t('profile.cardLoading')}
				>
					{#snippet shape()}
						<!-- As the card lays itself out: its level, its numbers, its games, its achievements. -->
						<div class="shaped">
							<Skeleton text="subheading" width="40%" />
							<div class="numbers">
								<Skeleton text="body" width="70%" />
							</div>
							<div class="games">
								<Skeleton text="subheading" width="25%" />
								<Skeleton text="body" />
								<Skeleton text="body" width="85%" />
								<Skeleton text="body" width="75%" />
							</div>
							<div class="achievements">
								<Skeleton surface height="var(--ui-size-row)" radius="group" />
							</div>
						</div>
					{/snippet}
					{#snippet children({ view: View, card: shownCard })}
						<View
							{i18n}
							{games}
							card={shownCard}
							{claimBack}
							onStep={(back) => (achievementsBack = back)}
						/>
					{/snippet}
				</Wait>
			{/if}
		</div>
	{/if}
	<!-- Anyone else's one choice at the foot, as the boards draw it. -->
	{#if screen !== 'gone' && choices.length === 1 && !achievementsBack}
		<Button variant="secondary" wide haspopup="dialog" onclick={() => menu.choose('report')}>
			{i18n.t(CHOICES.report)}
		</Button>
	{/if}
</Sheet>

{#if shown && asking}
	<Dialog
		labelledby="{id}-ask"
		describedby={step.current.kind === 'confirm' ? `${id}-means` : undefined}
		close={i18n.t(screen === 'confirm' || screen === 'reasons' ? 'member.cancel' : 'member.close')}
		asks={screen === 'confirm' || screen === 'reasons'}
		{busy}
		onClose={() => menu.back()}
	>
		{#key screen}
			<div class="step" {@attach focusSafe}>
				{#if step.current.kind === 'confirm'}
					{@const asked = askFor(step.current.action, view, shown)}
					{@render who(shown, 48, false)}
					<h2 id="{id}-ask">{i18n.t(asked.ask, { name: shown.name })}</h2>
					<p id="{id}-means" class="means">{i18n.t(asked.means)}</p>
				{:else if step.current.kind === 'reasons'}
					<h2 id="{id}-ask">{i18n.t('member.reportWhy', { name: shown.name })}</h2>
				{:else if step.current.kind === 'reported'}
					<p id="{id}-ask" class="said">{i18n.t('member.reported')}</p>
				{:else if step.current.kind === 'refused'}
					<p id="{id}-ask" class="said">{i18n.t(step.current.text)}</p>
				{:else if step.current.kind === 'unanswered'}
					<p id="{id}-ask" class="said">{i18n.t('member.noAnswer')}</p>
				{/if}
				{#if step.current.kind === 'confirm'}
					{@const action = step.current.action}
					<div class="buttons">
						<span class="safe">
							<Button variant="secondary" onclick={() => menu.back()}>
								{i18n.t('member.cancel')}
							</Button>
						</span>
						<Button
							variant={action === 'makeHost' ? 'primary' : 'danger'}
							describedby="{id}-means"
							onclick={() => void menu.confirm()}
						>
							{i18n.t(busy ? 'member.sending' : CHOICES[action])}
						</Button>
					</div>
				{:else if step.current.kind === 'reasons'}
					{@const sending = step.current.sending}
					<div class="buttons reasons">
						{#each REPORT_REASONS as reason (reason)}
							<Button variant="secondary" onclick={() => void menu.report(reason)}>
								{i18n.t(sending === reason ? 'member.sending' : REASONS[reason])}
							</Button>
						{/each}
						<span class="safe">
							<Button variant="secondary" onclick={() => menu.back()}>
								{i18n.t('member.cancel')}
							</Button>
						</span>
					</div>
				{:else}
					<div class="buttons">
						{#if step.current.kind === 'unanswered'}
							<Button onclick={() => void menu.retry()}>
								{i18n.t(busy ? 'member.sending' : 'failure.retry')}
							</Button>
						{/if}
						<span class="safe">
							<Button variant="secondary" onclick={() => menu.back()}>
								{i18n.t('member.close')}
							</Button>
						</span>
					</div>
				{/if}
			</div>
		{/key}
	</Dialog>
{/if}

<style>
	p {
		margin: 0;
	}

	.who {
		display: flex;
		align-items: center;
		gap: var(--ui-space-3);
		min-width: 0;
	}

	.face {
		display: flex;
		flex: none;
	}

	/* Away: their avatar faded, while the words under the name say so. */
	.face.away {
		filter: grayscale(1);
		opacity: 0.5;
	}

	.words {
		min-width: 0;
	}

	/* Their name, cut short where it ends, the crown always in view after it. */
	.name {
		display: flex;
		align-items: center;
		gap: var(--ui-space-2);
		min-width: 0;
		margin: 0;
		font: var(--ui-text-subheading);
	}

	h2.name {
		font: var(--ui-text-heading);
	}

	.cut {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.crown {
		display: flex;
		flex: none;
		color: var(--ui-primary);
	}

	.tags {
		color: var(--ui-muted);
		font: var(--ui-text-small);
	}

	.gone {
		color: var(--ui-muted);
	}

	/* The card's shape, its pieces as far apart as the card's own (PlayerCard.svelte). */
	.shaped {
		display: flex;
		flex-direction: column;
	}

	.numbers {
		margin-top: 12px;
	}

	.games {
		display: flex;
		flex-direction: column;
		gap: 6px;
		margin-top: 14px;
	}

	.achievements {
		margin-top: 16px;
	}

	.step {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-4);
	}

	.step h2 {
		margin: 0;
		font: var(--ui-text-heading);
		overflow-wrap: anywhere;
	}

	.means {
		color: var(--ui-muted);
	}

	.said {
		font: var(--ui-text-subheading);
	}

	/* The question's two side by side, each as wide as they share, where they fit, and one under the
	   other where they don't; a report's reasons one under the other, as wide as the dialog. */
	.buttons {
		display: flex;
		flex-wrap: wrap;
		gap: var(--ui-space-3);
	}

	.buttons > :global(*) {
		flex: 1 1 auto;
	}

	.buttons.reasons {
		flex-direction: column;
		gap: var(--ui-space-2);
	}

	/* "Cancel" a step apart from the reasons, which look alike. */
	.reasons .safe {
		margin-top: var(--ui-space-3);
	}

	.safe {
		display: flex;
	}

	.safe > :global(button) {
		flex: 1 1 auto;
	}
</style>
