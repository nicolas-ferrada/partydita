<script lang="ts">
	// The avatar picker, in the account screen's step for the character: the account's own choices
	// first, the automatic one, the initial, the 3D character's portrait once the player has a
	// character, and each linked account's photo, each named under it, then the presets, as one group
	// of radio buttons with the current choice ringed, as anything picked is. A pick is saved at once,
	// so the arrow keys only move the focus among them, and Space, a click, a tap or a controller's A
	// picks the focused one: browsing them never sends a change. Tab goes in and out of the group, and
	// the d-pad moves among them as among any controls. A refusal says why under them.
	import type { MessageKey, Session } from '@partydita/core';
	import type { AvatarPreset, PublicUser } from '@partydita/protocol';
	import { Avatar, FailureNote, type I18n } from '@partydita/ui';
	import { saveProfile, type ProfileRefusal, type ProfileSave } from './account';
	import type { AvatarOption } from './avatarChoices';
	import type { Step } from './maintenance';
	import { PROVIDER_NAMES } from './providers';

	let {
		i18n,
		session,
		playerId,
		nickname,
		options,
		marked,
		onSaved,
		onMaintenance,
	}: {
		i18n: I18n;
		/** Keeps the session the change answers. */
		session: Pick<Session, 'replaceWith'>;
		playerId: string;
		/** The nickname, whose initial some choices draw. */
		nickname: string;
		/** Every choice the account has. */
		options: readonly AvatarOption[];
		/** The current choice's id. */
		marked: string;
		/** A pick was saved: the player as the server answered them, and the choice's id. */
		onSaved: (user: PublicUser, id: string) => void;
		/** A pick met the server's maintenance: its screen's "Try again" runs `step` again. */
		onMaintenance: (step: Step) => void;
	} = $props();

	const PRESET_NAMES = {
		paw: 'avatar.paw',
		rabbit: 'avatar.rabbit',
		bird: 'avatar.bird',
		bee: 'avatar.bee',
		pizza: 'avatar.pizza',
		icecream: 'avatar.icecream',
		rocket: 'avatar.rocket',
		gamepad: 'avatar.gamepad',
		music: 'avatar.music',
		bolt: 'avatar.bolt',
		heart: 'avatar.heart',
		masks: 'avatar.masks',
	} as const satisfies Record<AvatarPreset, MessageKey>;

	const id = $props.id();
	const own = $derived(options.filter((option) => option.kind !== 'preset'));
	const presets = $derived(options.filter((option) => option.kind === 'preset'));
	// The pick being saved, marked meanwhile, and the marked choice again if it fails.
	let saving = $state<string>();
	const checked = $derived(saving ?? marked);
	let refused = $state<ProfileRefusal>();
	let failure = $state.raw<{
		readonly note: Extract<ProfileSave, { kind: 'note' }>;
		readonly option: AvatarOption;
	}>();

	const name = (option: AvatarOption): string => {
		switch (option.kind) {
			case 'default':
				return i18n.t('account.avatarDefault');
			case 'initial':
				return i18n.t('account.avatarInitial');
			case 'character':
				return i18n.t('account.avatarCharacter');
			case 'preset':
				return i18n.t(PRESET_NAMES[option.choice]);
			case 'photo':
				return i18n.t('account.avatarPhoto', {
					provider: i18n.t(PROVIDER_NAMES[option.provider]),
				});
		}
	};

	const pick = async (option: AvatarOption): Promise<void> => {
		saving = option.id;
		refused = undefined;
		failure = undefined;
		const saved = await saveProfile(session, { avatar: option.choice });
		saving = undefined;
		if (saved.kind === 'saved') onSaved(saved.user, option.id);
		else if (saved.kind === 'maintenance') onMaintenance(() => pick(option));
		else if (saved.kind === 'refused') refused = saved.text;
		else if (saved.kind === 'note') failure = { note: saved, option };
		// Signed out: the screen closes.
	};

	// One pick at a time: another press while one is saved leaves the radios as they are.
	const holdWhileSaving = (event: MouseEvent) => {
		if (saving !== undefined) event.preventDefault();
	};

	const STEPS: Readonly<Record<string, number>> = {
		ArrowRight: 1,
		ArrowDown: 1,
		ArrowLeft: -1,
		ArrowUp: -1,
	};

	// The arrows move the focus to the next or the previous choice, around the group, without
	// picking it as a radio group's arrows would.
	const moveFocus = (event: KeyboardEvent & { currentTarget: HTMLInputElement }) => {
		const step = STEPS[event.key];
		if (step === undefined || event.altKey || event.ctrlKey || event.metaKey) return;
		const group = event.currentTarget.closest('fieldset');
		if (!group) return;
		event.preventDefault();
		const radios = [...group.querySelectorAll('input')];
		const at = radios.indexOf(event.currentTarget);
		radios[(at + step + radios.length) % radios.length]?.focus();
	};
</script>

{#snippet choice(option: AvatarOption, captioned: boolean)}
	<label class="choice">
		<input
			type="radio"
			name="{id}-avatar"
			value={option.id}
			checked={checked === option.id}
			onclick={holdWhileSaving}
			onchange={() => void pick(option)}
			onkeydown={moveFocus}
		/>
		<span class="picture">
			<!-- A choice rather than the player: no ring of their rank. -->
			<Avatar
				id={playerId}
				{nickname}
				avatar={option.key}
				size={44}
				label={i18n.t('avatar.label', { name: nickname })}
				framed={false}
			/>
		</span>
		<span class={captioned ? 'caption' : 'hidden'}>{name(option)}</span>
	</label>
{/snippet}

<fieldset
	class="picker"
	aria-busy={saving !== undefined}
	aria-describedby={refused ? `${id}-refused` : undefined}
>
	<legend>{i18n.t('account.avatar')}</legend>
	<div class="own">
		{#each own as option (option.id)}
			{@render choice(option, true)}
		{/each}
	</div>
	<div class="presets">
		{#each presets as option (option.id)}
			{@render choice(option, false)}
		{/each}
	</div>
	{#if refused}
		<p id="{id}-refused" class="refused" role="alert">{i18n.t(refused)}</p>
	{:else if failure}
		{@const { option } = failure}
		<FailureNote {i18n} note={failure.note} onRetry={() => void pick(option)} />
	{/if}
</fieldset>

<style>
	fieldset {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-3);
		min-width: 0;
		margin: 0;
		padding: 0;
		border: 0;
	}

	legend {
		margin-bottom: var(--ui-space-2);
		padding: 0;
		font: var(--ui-text-subheading);
	}

	/* The account's own choices, each named under it, wrapping where they don't fit. */
	.own {
		display: flex;
		flex-wrap: wrap;
		gap: var(--ui-space-2);
	}

	.own .choice {
		width: 76px;
	}

	/* The presets, as many to a line as fit, onto as many lines as they need. */
	.presets {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(56px, 1fr));
		gap: var(--ui-space-1);
	}

	.choice {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--ui-space-1);
		padding: var(--ui-space-2) 0;
		cursor: pointer;
		-webkit-tap-highlight-color: transparent;
	}

	/* The radio itself is kept for the keyboard, screen readers and a gamepad's focus, over the
	   whole choice, and the choice drawn as its avatar instead. */
	input {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		margin: 0;
		opacity: 0;
		cursor: pointer;
	}

	/* Finger-sized: the avatar, and the room around it for its ring. */
	.picture {
		display: grid;
		place-items: center;
		width: var(--ui-size-touch);
		height: var(--ui-size-touch);
		border-radius: 50%;
	}

	/* The one look of what's picked: a ring out of its edge, as far out as the focus ring's. */
	input:checked ~ .picture {
		box-shadow:
			0 0 0 var(--ui-size-ring-offset) var(--ui-sheet),
			0 0 0 calc(var(--ui-size-ring-offset) + var(--ui-size-ring)) var(--ui-selected);
	}

	@media (hover: hover) {
		input:not(:checked):hover ~ .picture {
			box-shadow: 0 0 0 var(--ui-size-ring-offset) rgb(var(--ui-text-rgb) / 35%);
		}
	}

	input:focus ~ .picture {
		outline: var(--ui-size-ring) solid var(--ui-ring);
		outline-offset: var(--ui-size-ring-offset);
	}

	/* A click or a tap shows no ring, and the keyboard and a gamepad do, as on every button. Safari
	   before 15.4 has no :focus-visible and skips this rule, so it keeps the ring on every focus. */
	:global(html:not([data-gamepad])) input:focus:not(:focus-visible) ~ .picture {
		outline: none;
	}

	/* Each own choice's name under it, quieter, but the one picked's. */
	.caption {
		color: var(--ui-muted);
		font: var(--ui-text-small);
		text-align: center;
		overflow-wrap: anywhere;
	}

	input:checked ~ .caption {
		color: var(--ui-text);
		font-weight: 700;
	}

	/* For screen readers only. */
	.hidden {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip: rect(0 0 0 0);
		white-space: nowrap;
	}

	.refused {
		margin: 0;
		color: var(--ui-danger-words);
		font: var(--ui-text-label);
	}
</style>
