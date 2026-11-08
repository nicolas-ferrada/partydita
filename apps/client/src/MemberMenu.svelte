<script lang="ts">
	// A member's menu, a small dialog over the screen, from their row in the room's panel: who they
	// are, then, for the host, handing them the role, removing them and blocking them, and for
	// anyone, reporting them. Each of the host's asks first, and a report asks why. Done, the host's
	// closes it, and the panel shows what it did; a report says it was sent, a refusal says why, and
	// no answer offers "Try again". A member who's no longer in the room says so. Each step opens with
	// the focus on its safe choice, "Close" or "Cancel", so that a press meant for something else
	// never acts, and the dialog gives the focus back to what had it. "Close", "Cancel", a tap
	// outside, Escape and B close it, but not while an action is on its way.
	import type { MessageKey, RoomConnection } from '@partydita/core';
	import { REPORT_REASONS, type ReportReason } from '@partydita/protocol';
	import { Button, MemberFace, type I18n } from '@partydita/ui';
	import { tick, untrack } from 'svelte';
	import { fromStore } from 'svelte/store';
	import { busyIn, choicesFor, createMemberMenu, type Choice, type HostAction } from './memberMenu';
	import { membersOf, tagsOf, type Member } from './roomMembers';

	let {
		i18n,
		connection,
		member: memberId,
		claimBack,
		onClose,
	}: {
		i18n: I18n;
		/** The stay in the room, which sends each action, and says who's there. */
		connection: RoomConnection;
		/** The member's id. */
		member: string;
		/** Takes Back (Escape, B) while it shows, until the function it returns. */
		claimBack: (onBack: () => void) => () => void;
		onClose: () => void;
	} = $props();

	const CHOICES = {
		makeHost: 'member.makeHost',
		remove: 'member.remove',
		block: 'member.block',
		report: 'member.report',
	} as const satisfies Record<Choice, MessageKey>;

	const ASKS = {
		makeHost: 'member.makeHostConfirm',
		remove: 'member.removeConfirm',
		block: 'member.blockConfirm',
	} as const satisfies Record<HostAction, MessageKey>;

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

	// What had the focus as the menu opened, to give it back as it closes: read before any step
	// takes it, which a step's own attachment does before the dialog's.
	const before = document.activeElement;

	const open = () => {
		const release = claimBack(close);
		return () => {
			release();
			// Once the screen behind is no longer inert, which it is while this shows.
			void tick().then(() => {
				if (before instanceof HTMLElement && before.isConnected) before.focus();
			});
		};
	};

	// Each step starts with the focus on its safe choice.
	const focusSafe = (part: HTMLElement) => {
		part.querySelector<HTMLElement>('.safe button')?.focus();
	};
</script>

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
		aria-labelledby="{id}-name"
		aria-describedby={screen === 'choices' ? undefined : `${id}-says`}
		aria-busy={busy}
		{@attach open}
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
			{#key screen}
				<div class="step" {@attach focusSafe}>
					{#if screen === 'gone'}
						<p id="{id}-says">{i18n.t('member.gone')}</p>
					{:else if step.current.kind === 'confirm'}
						<p id="{id}-says">{i18n.t(ASKS[step.current.action], { name: shown.name })}</p>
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
								<Button danger={choice === 'block'} onclick={() => menu.choose(choice)}>
									{i18n.t(CHOICES[choice])}
								</Button>
							{/each}
						{:else if screen === 'confirm' && step.current.kind === 'confirm'}
							<Button
								danger={step.current.action === 'block'}
								describedby="{id}-says"
								onclick={() => void menu.confirm()}
							>
								{i18n.t(busy ? 'member.sending' : CHOICES[step.current.action])}
							</Button>
						{:else if screen === 'reasons' && step.current.kind === 'reasons'}
							{@const sending = step.current.sending}
							{#each REPORT_REASONS as reason (reason)}
								<Button onclick={() => void menu.report(reason)}>
									{i18n.t(sending === reason ? 'member.sending' : REASONS[reason])}
								</Button>
							{/each}
						{:else if screen === 'unanswered'}
							<Button onclick={() => void menu.retry()}>
								{i18n.t(busy ? 'member.sending' : 'failure.retry')}
							</Button>
						{/if}
						<span class="safe">
							<Button quiet onclick={close}>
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
				<Button quiet onclick={close}>{i18n.t('member.close')}</Button>
			</span>
		{/if}
	</div>
</div>

<style>
	/* Over the plaza, the screen's bar and its panels, and under the maintenance screen. The dialog
	   sits in the middle of the screen. */
	.layer {
		position: fixed;
		z-index: 6;
		inset: 0;
		box-sizing: border-box;
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 16px;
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

	.dialog {
		position: relative;
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		gap: 16px;
		width: 100%;
		max-width: 360px;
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

	.who {
		display: flex;
		align-items: center;
		gap: 12px;
		min-width: 0;
	}

	.who > div {
		min-width: 0;
	}

	h2 {
		margin: 0;
		overflow: hidden;
		font-size: 1.25rem;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.tags {
		font-size: 0.875rem;
		opacity: 0.8;
	}

	.step {
		display: flex;
		flex-direction: column;
		gap: 16px;
	}

	.step > p {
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

	.buttons :global(button) {
		width: 100%;
	}
</style>
