<script lang="ts">
	// The panel over the plaza for a player in no room: "Create a room", and "Join" with a room's code,
	// typed in any case, which Enter in its field presses too. Where the app runs in an activity,
	// a button goes to the activity's room. The button of a way in on its way says so, and the others
	// wait for it. Why the last one failed shows under them, or why the last stay ended, when the
	// player left it from another tab or device, the host took them out, or the room is gone or
	// full, and a screen reader reads it as it shows. A code that isn't one, or finds no room, gives
	// the focus back to its field.
	import { ROOM_CODE_LENGTH } from '@partydita/protocol';
	import { Button, type I18n } from '@partydita/ui';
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

	const id = $props.id();
	let typed = $state('');
	let field = $state<HTMLInputElement>();
	const finding = $derived(standing.kind === 'finding' ? standing.way : undefined);
	const failure = $derived(standing.kind === 'none' ? standing.failure : undefined);
	const ended = $derived(standing.kind === 'none' ? standing.ended : undefined);
	// The code's own failures, which the field is there to fix.
	const badCode = $derived(failure === 'room.badCode' || failure === 'room.notFound');

	const join = async (): Promise<void> => {
		if (finding !== undefined) return;
		await onJoin(typed);
		// Joined, the panel is gone, and so is what it said.
		if (!field?.isConnected) return;
		if (badCode) {
			field?.focus();
			field?.select();
		}
	};

	const onKey = (event: KeyboardEvent) => {
		if (event.key !== 'Enter' || event.isComposing) return;
		event.preventDefault();
		void join();
	};
</script>

<section class="panel" aria-labelledby="{id}-title" aria-busy={finding !== undefined}>
	<h2 id="{id}-title">{i18n.t('room.title')}</h2>
	<div class="ways">
		<Button onclick={onCreate}>
			{i18n.t(finding === 'create' ? 'room.creating' : 'room.create')}
		</Button>
		<span class="or">{i18n.t('room.or')}</span>
		<div class="code">
			<label for="{id}-code">{i18n.t('room.code')}</label>
			<div class="join">
				<input
					bind:this={field}
					bind:value={typed}
					id="{id}-code"
					type="text"
					autocomplete="off"
					autocapitalize="characters"
					spellcheck="false"
					maxlength={ROOM_CODE_LENGTH}
					enterkeyhint="go"
					aria-invalid={badCode}
					aria-describedby="{id}-failure"
					onkeydown={onKey}
				/>
				<Button onclick={() => void join()}>
					{i18n.t(finding === 'code' ? 'room.joining' : 'room.join')}
				</Button>
			</div>
		</div>
	</div>
	{#if activity}
		<div class="activity">
			<Button quiet onclick={onActivity}>
				{i18n.t(finding === 'activity' ? 'room.activityJoining' : 'room.activity')}
			</Button>
		</div>
	{/if}
	<!-- There before what it says, so that a screen reader reads it as it shows. -->
	<div id="{id}-failure" class="failure" role="alert">
		{#if failure === 'room.badCode'}
			<p>{i18n.t('room.badCode', { length: ROOM_CODE_LENGTH })}</p>
		{:else if failure}
			<p>{i18n.t(failure)}</p>
		{:else if ended}
			<p>{i18n.t(ended)}</p>
		{/if}
	</div>
</section>

<style>
	/* In the plaza's ink, over it and under the screen's bar: as small as its ways in allow, which
	   sit on one line where they fit. */
	.panel {
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		max-width: 560px;
		margin: 8px auto 0;
		padding: 12px 16px;
		border-radius: 16px;
		background: rgb(29 20 64 / 88%);
		color: #fff;
		filter: drop-shadow(0 2px 6px rgb(0 0 0 / 35%));
	}

	/* Each part apart from the one before by margins, so that an empty one, as the failure's place
	   with nothing to say, takes no room. */
	h2 {
		margin: 0 0 8px;
		font-size: 1rem;
	}

	.activity,
	.failure p {
		margin-top: 8px;
	}

	.ways {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		gap: 8px 12px;
	}

	/* Level with the buttons beside it. */
	.or {
		align-self: center;
		opacity: 0.8;
	}

	/* A phone's panel has the code's line under "Create a room", where an "or" would hang alone at the
	   end of the line above. */
	@media (max-width: 480px) {
		.or {
			display: none;
		}
	}

	.code {
		display: flex;
		flex-direction: column;
		gap: 4px;
	}

	label {
		font-size: 0.875rem;
		opacity: 0.85;
	}

	.join {
		display: flex;
		gap: 8px;
	}

	/* Wide enough for a code's letters, set apart and in capitals however they're typed, and as tall
	   as a finger-sized button. */
	input {
		box-sizing: border-box;
		width: 7.5em;
		min-height: 44px;
		padding: 0 8px;
		border: 2px solid rgb(255 255 255 / 55%);
		border-radius: 12px;
		background: rgb(255 255 255 / 10%);
		color: inherit;
		font:
			600 1.125rem ui-monospace,
			'SFMono-Regular',
			Menlo,
			Consolas,
			monospace;
		letter-spacing: 0.3em;
		text-align: center;
		text-transform: uppercase;
	}

	input[aria-invalid='true'] {
		border-color: #ffb27a;
	}

	input:focus {
		outline: 3px solid #0b62d6;
		outline-offset: 2px;
	}

	.failure p {
		margin-bottom: 0;
		font-size: 0.9375rem;
	}
</style>
