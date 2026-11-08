<script lang="ts">
	// The player's 3D character on the account screen: its body's color, its accessory, or none, and
	// the accessory's color, each a group of radio buttons, beside a preview of the character as the
	// plaza draws it, which follows each pick at once. Nothing goes out until "Save", which saves it
	// to the profile, and the room the player is in is then told; saving what the profile has already
	// sends nothing. A refusal says why under it, as any other failure does, or it shows as the
	// maintenance screen. Saved, it says so until the next pick. The arrows pick within a group, as
	// radios do, and Tab goes from one group to the next; a controller's d-pad reaches every choice,
	// and A picks it. The accessory's color waits while there's no accessory to show it.
	import type { Session } from '@partydita/core';
	import { ACCENT_COLORS, BODY_COLORS } from '@partydita/plaza/characters';
	import {
		CHARACTER_ACCENTS,
		CHARACTER_ACCESSORIES,
		CHARACTER_BODIES,
		type Character,
		type PublicUser,
	} from '@partydita/protocol';
	import { Button, FailureNote, type I18n } from '@partydita/ui';
	import { saveProfile, type ProfileRefusal, type ProfileSave } from './account';
	import {
		ACCESSORY_NAMES,
		characterChange,
		COLOR_NAMES,
		startingCharacter,
	} from './characterChoices';
	import CharacterPreview from './CharacterPreview.svelte';
	import type { Step } from './maintenance';

	let {
		i18n,
		session,
		user,
		threeD,
		onSaved,
		onMaintenance,
	}: {
		i18n: I18n;
		/** Keeps the session the change answers. */
		session: Pick<Session, 'replaceWith'>;
		/** The player as the server last said: their id, and the character the profile has. */
		user: Pick<PublicUser, 'id' | 'character'>;
		/** Whether the preview may draw in 3D: not where the plaza is off or fell back to 2D. */
		threeD: boolean;
		/** The character was saved: the player as the server answered them. */
		onSaved: (user: PublicUser) => void;
		/** A press met the server's maintenance: its screen's "Try again" runs `step` again. */
		onMaintenance: (step: Step) => void;
	} = $props();

	const id = $props.id();
	// What the player picked, until it's saved: the profile's character shows otherwise.
	let picked = $state.raw<Character>();
	const character = $derived(picked ?? startingCharacter(user));
	let busy = $state(false);
	let saved = $state(false);
	let refused = $state<ProfileRefusal>();
	let failure = $state.raw<Extract<ProfileSave, { kind: 'note' }>>();

	const pick = (change: Partial<Character>) => {
		picked = { ...character, ...change };
		saved = false;
		refused = undefined;
	};

	const save = async (): Promise<void> => {
		if (busy) return;
		const change = characterChange(character, user.character);
		// Nothing changed: nothing to send.
		if (change === null) {
			picked = undefined;
			return;
		}
		busy = true;
		saved = false;
		refused = undefined;
		failure = undefined;
		const sent = character;
		const answer = await saveProfile(session, change);
		busy = false;
		if (answer.kind === 'saved') {
			// What the player picked meanwhile isn't what was saved, and stays picked.
			if (picked === sent) picked = undefined;
			saved = picked === undefined;
			onSaved(answer.user);
		} else if (answer.kind === 'maintenance') onMaintenance(save);
		else if (answer.kind === 'refused') refused = answer.text;
		else if (answer.kind === 'note') failure = answer;
		// Signed out: the screen closes.
	};
</script>

{#snippet swatch(group: string, label: string, color: string, checked: boolean, onpick: () => void)}
	<label class="swatch">
		<input type="radio" name="{id}-{group}" {checked} aria-label={label} onchange={onpick} />
		<span class="dot" style:background={color}></span>
	</label>
{/snippet}

<section class="character" aria-labelledby="{id}-title" aria-busy={busy}>
	<h3 id="{id}-title">{i18n.t('account.character')}</h3>
	<div class="layout">
		<CharacterPreview
			label={i18n.t('account.characterPreview')}
			id={user.id}
			{character}
			{threeD}
		/>
		<div class="groups">
			<fieldset>
				<legend>
					<span>{i18n.t('account.characterBody')}</span>
					<span class="current">{i18n.t(COLOR_NAMES[character.body])}</span>
				</legend>
				<div class="swatches">
					{#each CHARACTER_BODIES as body (body)}
						{@render swatch(
							'body',
							i18n.t(COLOR_NAMES[body]),
							BODY_COLORS[body],
							character.body === body,
							() => pick({ body }),
						)}
					{/each}
				</div>
			</fieldset>
			<fieldset>
				<legend>
					<span>{i18n.t('account.characterAccessory')}</span>
				</legend>
				<div class="pills">
					{#each CHARACTER_ACCESSORIES as accessory (accessory)}
						<label class="pill">
							<input
								type="radio"
								name="{id}-accessory"
								checked={character.accessory === accessory}
								onchange={() => pick({ accessory })}
							/>
							<span class="name">{i18n.t(ACCESSORY_NAMES[accessory])}</span>
						</label>
					{/each}
				</div>
			</fieldset>
			<fieldset disabled={character.accessory === 'none'}>
				<legend>
					<span>{i18n.t('account.characterAccent')}</span>
					<span class="current">{i18n.t(COLOR_NAMES[character.accent])}</span>
				</legend>
				<div class="swatches">
					{#each CHARACTER_ACCENTS as accent (accent)}
						{@render swatch(
							'accent',
							i18n.t(COLOR_NAMES[accent]),
							ACCENT_COLORS[accent],
							character.accent === accent,
							() => pick({ accent }),
						)}
					{/each}
				</div>
			</fieldset>
		</div>
	</div>
	<div class="save">
		<Button onclick={() => void save()}>
			{i18n.t(busy ? 'account.saving' : 'account.save')}
		</Button>
		<!-- There before it says anything, so that a screen reader reads it as it does. -->
		<p class="saved" role="status">{saved ? i18n.t('account.saved') : ''}</p>
	</div>
	{#if refused}
		<p class="refused" role="alert">{i18n.t(refused)}</p>
	{:else if failure}
		<FailureNote {i18n} note={failure} onRetry={() => void save()} />
	{/if}
</section>

<style>
	.character {
		display: flex;
		flex-direction: column;
		gap: 12px;
		min-width: 0;
	}

	h3 {
		margin: 0;
		font-size: 1rem;
		font-weight: 600;
	}

	/* The preview beside the choices, or over them where they don't fit beside it. */
	.layout {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-start;
		gap: 12px 16px;
	}

	.layout > :global(:first-child) {
		margin: 0 auto;
	}

	.groups {
		display: flex;
		flex: 1 1 232px;
		flex-direction: column;
		gap: 12px;
		min-width: 0;
	}

	fieldset {
		min-width: 0;
		margin: 0;
		padding: 0;
		border: 0;
	}

	fieldset:disabled {
		opacity: 0.45;
	}

	legend {
		display: flex;
		flex-wrap: wrap;
		gap: 0 8px;
		margin-bottom: 6px;
		padding: 0;
		font-size: 0.875rem;
		font-weight: 600;
	}

	.current {
		font-weight: 400;
		opacity: 0.85;
	}

	.swatches,
	.pills {
		display: flex;
		flex-wrap: wrap;
		gap: 4px;
	}

	.swatch,
	.pill {
		position: relative;
		cursor: pointer;
		/* No double-tap zoom, so a tap picks at once. */
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	fieldset:disabled .swatch {
		cursor: default;
	}

	/* The radio itself is kept for the keyboard, screen readers and a gamepad's focus, over the
	   whole choice, which is drawn instead. */
	input {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		margin: 0;
		opacity: 0;
		cursor: inherit;
	}

	/* A finger-sized target, its color in a ring that a dark one shows against the panel. */
	.swatch {
		display: grid;
		place-items: center;
		width: 44px;
		height: 44px;
	}

	.dot {
		box-sizing: border-box;
		width: 32px;
		height: 32px;
		border: 2px solid rgb(255 255 255 / 45%);
		border-radius: 50%;
	}

	input:checked + .dot {
		box-shadow:
			0 0 0 3px rgb(29 20 64),
			0 0 0 6px #fff;
	}

	/* As the room's choices are, finger-sized pills, the one picked filled. */
	.pill .name {
		display: flex;
		align-items: center;
		box-sizing: border-box;
		min-height: 44px;
		padding: 4px 14px;
		border: 2px solid rgb(255 255 255 / 35%);
		border-radius: 22px;
		line-height: 1.2;
	}

	input:checked + .name {
		border-color: #5b3cc4;
		background: #5b3cc4;
		font-weight: 600;
	}

	@media (hover: hover) {
		.pill input:not(:checked):hover + .name {
			background: rgb(255 255 255 / 15%);
		}
	}

	input:focus + .dot,
	input:focus + .name {
		outline: 3px solid #0b62d6;
		outline-offset: 2px;
	}

	/* A click or a tap shows no ring, and the keyboard and a gamepad do, as on every button. Safari
	   before 15.4 has no :focus-visible and skips this rule, so it keeps the ring on every focus. */
	:global(html:not([data-gamepad])) input:focus:not(:focus-visible) + .dot,
	:global(html:not([data-gamepad])) input:focus:not(:focus-visible) + .name {
		outline: none;
	}

	.save {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 8px 12px;
	}

	p {
		margin: 0;
	}

	.saved {
		font-size: 0.875rem;
		opacity: 0.85;
	}

	.refused {
		color: #ffc2c2;
		font-weight: 600;
	}
</style>
