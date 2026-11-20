<script lang="ts">
	// The ways into a room, in Friends, where home couldn't come, under its title, "Play with
	// friends": "Try again", which goes home again, the screen's main action, and under "or", the
	// field for a room's code with "Join" (CodeField.svelte). The button of a way in on its way says
	// so, and the others wait for it. A code that isn't one, or finds no room, says so under its
	// field; why home couldn't come shows under them all, or why the last stay ended, where home was
	// that room. A screen reader reads each as it shows.
	import { ROOM_CODE_LENGTH } from '@partydita/protocol';
	import { Button, type I18n } from '@partydita/ui';
	import CodeField from './CodeField.svelte';
	import type { RoomsState } from './rooms';

	let {
		i18n,
		standing,
		onRetry,
		onJoin,
	}: {
		i18n: I18n;
		/** Where home couldn't come, or on the way into a room from here. */
		standing: Extract<RoomsState, { kind: 'failed' | 'finding' }>;
		/** Goes home again. */
		onRetry: () => void;
		/** Joins the room with the code the player typed, and settles once that's done. */
		onJoin: (typed: string) => Promise<void>;
	} = $props();

	const finding = $derived(standing.kind === 'finding' ? standing.way : undefined);
	const failure = $derived(standing.kind === 'failed' ? standing.failure : undefined);
	// The code's own failures, which the field is there to fix, and say so under it.
	const codeFailure = $derived(
		failure === 'room.badCode'
			? i18n.t('room.badCode', { length: ROOM_CODE_LENGTH })
			: failure === 'room.notFound'
				? i18n.t(failure)
				: undefined,
	);
	// Why anything else failed, or ended, under every way in.
	const said = $derived(
		failure === undefined || codeFailure !== undefined ? undefined : i18n.t(failure),
	);

	const retry = (): void => {
		if (finding === undefined) onRetry();
	};
</script>

<div class="ways" aria-busy={finding !== undefined}>
	<Button wide onclick={retry}>
		{i18n.t(finding === undefined || finding === 'code' ? 'failure.retry' : 'room.loading')}
	</Button>
	<p class="or">{i18n.t('room.or')}</p>
	<CodeField
		{i18n}
		label={i18n.t('room.code')}
		joining={finding === 'code'}
		waiting={finding !== undefined}
		error={codeFailure}
		{onJoin}
	/>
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

	/* What it says brings its own gap, so that it takes no room while it says nothing. */
	.failure {
		margin-top: calc(-1 * var(--ui-space-4));
	}

	.failure p {
		margin: var(--ui-space-4) 0 0;
		font: var(--ui-text-body);
	}
</style>
