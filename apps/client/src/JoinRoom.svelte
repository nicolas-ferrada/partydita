<script lang="ts">
	// The ways into a room, in Friends for a player in no room, under its title, "Play with friends":
	// "Create a room", the screen's main action, and under "or", "Join" beside the field for a room's
	// code, typed in any case, which Enter in its field presses too. Where the app runs in an
	// activity, a button goes to the activity's room. The button of a way in on its way says so, and
	// the others wait for it. A code that isn't one, or finds no room, says so under its field, and
	// gives the focus back to it; why any other way in failed shows under them all, or why the last
	// stay ended, when the player left it from another tab or device, the host took them out, or the
	// room is gone or full. A screen reader reads each as it shows.
	import { ROOM_CODE_LENGTH } from '@partydita/protocol';
	import { Button, Field, type I18n } from '@partydita/ui';
	import type { RoomsState } from './rooms';

	let {
		i18n,
		standing,
		activity,
		onCreate,
		onJoin,
		onActivity,
	}: {
		i18n: I18n;
		/** In no room, or on the way into one. */
		standing: Extract<RoomsState, { kind: 'none' | 'finding' }>;
		/** Whether the app runs in an activity, whose room the player can go to. */
		activity: boolean;
		onCreate: () => void;
		/** Joins the room with the code the player typed, and settles once that's done. */
		onJoin: (typed: string) => Promise<void>;
		onActivity: () => void;
	} = $props();

	let typed = $state('');
	let field: HTMLInputElement | undefined;
	const finding = $derived(standing.kind === 'finding' ? standing.way : undefined);
	const failure = $derived(standing.kind === 'none' ? standing.failure : undefined);
	const ended = $derived(standing.kind === 'none' ? standing.ended : undefined);
	// The code's own failures, which the field is there to fix, and say so under it.
	const codeFailure = $derived(
		failure === 'room.badCode'
			? i18n.t('room.badCode', { length: ROOM_CODE_LENGTH })
			: failure === 'room.notFound'
				? i18n.t(failure)
				: undefined,
	);
	// Why anything else ended or failed, under every way in.
	const said = $derived.by(() => {
		if (failure === 'room.badCode' || failure === 'room.notFound') return undefined;
		if (failure) return i18n.t(failure);
		return ended && i18n.t(ended);
	});

	const join = async (): Promise<void> => {
		if (finding !== undefined) return;
		await onJoin(typed);
		// Joined, the ways in are gone, and so is what they said.
		if (!field?.isConnected) return;
		if (codeFailure !== undefined) {
			field.focus();
			field.select();
		}
	};

	const onKey = (event: KeyboardEvent) => {
		if (event.key !== 'Enter' || event.isComposing) return;
		event.preventDefault();
		void join();
	};
</script>

{#snippet joinButton()}
	<Button variant="secondary" onclick={() => void join()}>
		{i18n.t(finding === 'code' ? 'room.joining' : 'room.join')}
	</Button>
{/snippet}

<div class="ways" aria-busy={finding !== undefined}>
	<Button wide icon="plus" onclick={onCreate}>
		{i18n.t(finding === 'create' ? 'room.creating' : 'room.create')}
	</Button>
	<p class="or">{i18n.t('room.or')}</p>
	<div class="code">
		<Field
			label={i18n.t('room.code')}
			bind:value={typed}
			error={codeFailure}
			beside={joinButton}
			autocomplete="off"
			autocapitalize="characters"
			spellcheck="false"
			maxlength={ROOM_CODE_LENGTH}
			enterkeyhint="go"
			onkeydown={onKey}
			{@attach (input: HTMLInputElement) => {
				field = input;
			}}
		/>
	</div>
	{#if activity}
		<Button variant="secondary" wide onclick={onActivity}>
			{i18n.t(finding === 'activity' ? 'room.activityJoining' : 'room.activity')}
		</Button>
	{/if}
	<!-- There before what it says, so that a screen reader reads it as it shows. -->
	<div class="failure" role="alert">
		{#if said}
			<p>{said}</p>
		{/if}
	</div>
</div>

<style>
	.ways {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-4);
	}

	/* "or" in the middle of a line across the sheet. */
	.or {
		display: flex;
		align-items: center;
		gap: var(--ui-space-3);
		margin: 0;
		color: var(--ui-muted);
		font: var(--ui-text-small);
	}

	.or::before,
	.or::after {
		content: '';
		flex: 1;
		border-top: var(--ui-size-divider) solid var(--ui-raised);
	}

	/* A code's letters set apart and in capitals however they're typed, as the room shows its code. */
	.code :global(input) {
		letter-spacing: 0.3em;
		text-transform: uppercase;
	}

	/* What it says brings its own gap, so that it takes no room while it says nothing. */
	.failure {
		margin-top: calc(-1 * var(--ui-space-4));
	}

	.failure p {
		margin: var(--ui-space-4) 0 0;
		font: var(--ui-text-body);
	}
</style>
