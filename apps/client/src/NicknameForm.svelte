<script lang="ts">
	// The nickname on the account screen: a field that says and keeps its limit, and "Save" beside
	// it, or Enter in the field, which saves a changed nickname. A nickname the server refuses says
	// why under the field, which takes the focus back; any other failure shows under it, or as the
	// maintenance screen. Saved, it says so until the player types again. What they typed while it
	// was on its way stays in the field, unsaved.
	import type { Session } from '@partydita/core';
	import { NICKNAME_MAX_LENGTH, type PublicUser } from '@partydita/protocol';
	import { Button, FailureNote, Field, type I18n } from '@partydita/ui';
	import { saveProfile, type ProfileRefusal, type ProfileSave } from './account';
	import type { Step } from './maintenance';
	import { draftAfterSave } from './nicknameForm';

	let {
		i18n,
		session,
		current,
		onSaved,
		onMaintenance,
	}: {
		i18n: I18n;
		/** Keeps the session the change answers. */
		session: Pick<Session, 'replaceWith'>;
		/** The nickname now. */
		current: string;
		/** The nickname was saved: the player as the server answered them. */
		onSaved: (user: PublicUser) => void;
		/** A press met the server's maintenance: its screen's "Try again" runs `step` again. */
		onMaintenance: (step: Step) => void;
	} = $props();

	// What the player typed, until it's saved: the field shows the nickname now otherwise.
	let typed = $state<string>();
	const nickname = $derived(typed ?? current);
	let busy = $state(false);
	let saved = $state(false);
	let refused = $state<ProfileRefusal>();
	let failure = $state.raw<Extract<ProfileSave, { kind: 'note' }>>();
	let field: HTMLInputElement | undefined;

	const save = async (): Promise<void> => {
		if (busy) return;
		// Nothing changed: nothing to send.
		if (nickname === current) {
			typed = undefined;
			return;
		}
		busy = true;
		saved = false;
		refused = undefined;
		failure = undefined;
		const sent = nickname;
		const answer = await saveProfile(session, { nickname: sent });
		busy = false;
		if (answer.kind === 'saved') {
			typed = draftAfterSave(typed, sent);
			// What the player typed meanwhile isn't what was saved.
			saved = typed === undefined;
			onSaved(answer.user);
		} else if (answer.kind === 'maintenance') onMaintenance(save);
		else if (answer.kind === 'refused') {
			refused = answer.text;
			field?.focus();
			field?.select();
		} else if (answer.kind === 'note') failure = answer;
		// Signed out: the screen closes.
	};

	const onKey = (event: KeyboardEvent) => {
		if (event.key !== 'Enter' || event.isComposing) return;
		event.preventDefault();
		void save();
	};

	// The field's own input, which a refusal puts the focus back in.
	const held = (input: HTMLInputElement) => {
		field = input;
		return () => {
			field = undefined;
		};
	};
</script>

{#snippet saveButton()}
	<Button variant="secondary" {busy} onclick={() => void save()}>
		{i18n.t(busy ? 'account.saving' : 'account.save')}
	</Button>
{/snippet}

<div class="nickname" aria-busy={busy}>
	<Field
		label={i18n.t('account.nickname')}
		value={nickname}
		hint={i18n.t('account.nicknameLimit', { max: NICKNAME_MAX_LENGTH })}
		error={refused && i18n.t(refused)}
		beside={saveButton}
		maxlength={NICKNAME_MAX_LENGTH}
		autocomplete="nickname"
		autocapitalize="words"
		spellcheck="false"
		enterkeyhint="done"
		oninput={(event) => {
			typed = event.currentTarget.value;
			saved = false;
			refused = undefined;
		}}
		onkeydown={onKey}
		{@attach held}
	/>
	<!-- There before it says anything, so that a screen reader reads it as it does. -->
	<p class="saved" role="status">{saved ? i18n.t('account.saved') : ''}</p>
	{#if failure}
		<FailureNote {i18n} note={failure} onRetry={() => void save()} />
	{/if}
</div>

<style>
	.nickname {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-1);
	}

	.saved {
		margin: 0;
		color: var(--ui-muted);
		font: var(--ui-text-small);
	}
</style>
