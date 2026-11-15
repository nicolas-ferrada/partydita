<script lang="ts">
	// "Your character" as a step of "Your profile": the account's avatar choices, as the server says
	// them as it shows, which "Your character" holds under its preview. While they load it says so,
	// and a failure says why, with "Try again", or shows as the maintenance screen; once it's gone,
	// nothing it asked for shows. Its choices take the focus as they show, on the first one picked,
	// unless the player took it elsewhere meanwhile.
	import type { Session } from '@partydita/core';
	import type { Character, Me, PublicUser } from '@partydita/protocol';
	import { FailureNote, type I18n } from '@partydita/ui';
	import { untrack } from 'svelte';
	import { loadMe, type Loaded } from '../account';
	import { avatarOptions } from '../avatarChoices';
	import AvatarPicker from '../AvatarPicker.svelte';
	import CharacterPicker from '../CharacterPicker.svelte';
	import type { Step } from '../maintenance';

	let {
		i18n,
		session,
		player,
		threeD,
		onSaved,
		onTry,
		onMaintenance,
	}: {
		i18n: I18n;
		/** The signed-in player's session, which each change sends and keeps anew. */
		session: Pick<Session, 'send' | 'replaceWith'>;
		/** The signed-in player, as their session has them now. */
		player: PublicUser;
		/** Whether the preview may draw in 3D: not where the plaza is off or fell back to 2D. */
		threeD: boolean;
		/** The character is saved, or the profile had it already: the profile shows again. */
		onSaved: () => void;
		/** The character it shows, picked or as saved, on each change, and null as it goes. */
		onTry: (character: Character | null) => void;
		/** A step met the server's maintenance: its screen's "Try again" runs `step` again. */
		onMaintenance: (step: Step) => void;
	} = $props();

	// What the server said the account is, replaced whole by each answer.
	let me = $state.raw<Me>();
	let loading = $state(false);
	let failure = $state.raw<Extract<Loaded, { kind: 'note' }>>();
	const options = $derived(me ? avatarOptions(me) : []);
	// Once the step is gone, an answer still on its way shows nothing.
	let gone = false;

	/** Loads the avatar's choices: the maintenance screen's "Try again" repeats it. */
	const load = async (): Promise<void> => {
		if (loading) return;
		loading = true;
		failure = undefined;
		const loaded = await loadMe(session);
		loading = false;
		if (gone) return;
		if (loaded.kind === 'loaded') me = loaded.me;
		else if (loaded.kind === 'maintenance') onMaintenance(load);
		else if (loaded.kind === 'note') failure = loaded;
		// Signed out: the profile closes.
	};

	// As it shows. Untracked, so that what the load changes never loads it again.
	$effect(() => {
		untrack(() => void load());
		return () => {
			gone = true;
		};
	});

	// Without scrolling the preview out of a short screen. Until they show, the focus is on the
	// sheet, where the step put it, or nowhere.
	const choicesShow = (shown: HTMLElement) => {
		const now = document.activeElement;
		if (now !== null && now !== document.body && now !== shown.closest('[role="dialog"]')) return;
		shown.querySelector<HTMLElement>('input:checked')?.focus({ preventScroll: true });
	};

	/** An avatar the server saved: the player as it answered them, and the choice now marked. */
	const avatarSaved = (user: PublicUser, choice: string) => {
		if (me) me = { ...me, user, avatar: { ...me.avatar, choice } };
	};
</script>

{#if failure}
	<FailureNote {i18n} note={failure} onRetry={() => void load()} />
{/if}
{#if me}
	<div class="choices" {@attach choicesShow}>
		<CharacterPicker {i18n} {session} user={player} {threeD} {onSaved} {onTry} {onMaintenance}>
			<AvatarPicker
				{i18n}
				{session}
				playerId={player.id}
				nickname={player.name}
				{options}
				marked={me.avatar.choice}
				onSaved={avatarSaved}
				{onMaintenance}
			/>
		</CharacterPicker>
	</div>
{:else if !failure}
	<p class="loading" role="status">{i18n.t('account.characterLoading')}</p>
{/if}

<style>
	.choices {
		display: flex;
		flex-direction: column;
	}

	.loading {
		margin: 0;
		text-align: center;
	}
</style>
