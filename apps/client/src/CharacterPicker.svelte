<script lang="ts">
	// "Your character", a step of "Your profile": a preview of the character as the plaza draws it,
	// which follows each pick at once, beside the player's name, what the character is in words and
	// what it's for; then what its holder puts under it, the avatar's choices; then its body's color,
	// its accessory, or none, and the accessory's color, each a group of radio buttons that wraps onto
	// as many lines as it needs, none hidden off the side. Nothing goes out until "Save", which saves
	// it to the profile, and the room the player is in is then told; once the server says it's saved,
	// its holder takes the player back, and saving what the profile has already sends nothing and
	// goes back too. A refusal says why under it, as any other failure does, and the step stays, or
	// it shows as the maintenance screen. The arrows pick within a group, as radios do, and Tab goes
	// from one group to the next; a controller's d-pad reaches every choice, and A picks it. The
	// accessory's color waits while there's no accessory to show it. It tells its holder the
	// character it shows, as each pick changes it, saved or not, so that the plaza dresses the player
	// in it meanwhile, and that it shows none as it goes.
	import type { Session } from '@partydita/core';
	import { ACCENT_COLORS, BODY_COLORS } from '@partydita/plaza/characters';
	import {
		CHARACTER_ACCENTS,
		CHARACTER_ACCESSORIES,
		CHARACTER_BODIES,
		type Character,
		type PublicUser,
	} from '@partydita/protocol';
	import { Button, FailureNote, Icon, type I18n } from '@partydita/ui';
	import type { Snippet } from 'svelte';
	import { saveProfile, type ProfileRefusal, type ProfileSave } from './account';
	import {
		ACCESSORY_NAMES,
		characterChange,
		characterLine,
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
		onTry,
		onMaintenance,
		children,
	}: {
		i18n: I18n;
		/** Keeps the session the change answers. */
		session: Pick<Session, 'replaceWith'>;
		/** The player as the server last said: their id, name, and the character the profile has. */
		user: Pick<PublicUser, 'id' | 'name' | 'character'>;
		/** Whether the preview may draw in 3D: not where the plaza is off or fell back to 2D. */
		threeD: boolean;
		/**
		 * The character it shows is saved, as the server answered, or the profile had it already: its
		 * holder takes the player back.
		 */
		onSaved: () => void;
		/** The character it shows, picked or as saved, on each change, and null as it goes. */
		onTry: (character: Character | null) => void;
		/** A press met the server's maintenance: its screen's "Try again" runs `step` again. */
		onMaintenance: (step: Step) => void;
		/** What goes between the preview and the character's choices, as the avatar's. */
		children?: Snippet;
	} = $props();

	const id = $props.id();
	// What the player picked, until it's saved: the profile's character shows otherwise.
	let picked = $state.raw<Character>();
	const character = $derived(picked ?? startingCharacter(user));
	let busy = $state(false);
	let refused = $state<ProfileRefusal>();
	let failure = $state.raw<Extract<ProfileSave, { kind: 'note' }>>();

	const pick = (change: Partial<Character>) => {
		picked = { ...character, ...change };
		refused = undefined;
	};

	// Two effects, so that a pick tells the new character alone, and only going tells none.
	$effect(() => {
		onTry(character);
	});
	// Gone, a save still on its way takes no one back: its holder may show another step by then.
	let gone = false;
	$effect(() => () => {
		gone = true;
		onTry(null);
	});

	const save = async (): Promise<void> => {
		if (busy) return;
		const change = characterChange(character, user.character);
		// Nothing changed: nothing to send, and the profile has it.
		if (change === null) {
			picked = undefined;
			onSaved();
			return;
		}
		busy = true;
		refused = undefined;
		failure = undefined;
		// The pick as it stood when sent, none for the starting character the player didn't touch.
		const sent = picked;
		const answer = await saveProfile(session, change);
		busy = false;
		if (answer.kind === 'saved') {
			// What the player picked meanwhile isn't what was saved: it stays picked, and the step with
			// it, for a "Save" of its own.
			if (picked !== sent) return;
			picked = undefined;
			if (!gone) onSaved();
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

<section class="character" aria-busy={busy}>
	<div class="head">
		<CharacterPreview
			label={i18n.t('account.characterPreview')}
			id={user.id}
			{character}
			{threeD}
		/>
		<div class="about">
			<p class="name">{user.name}</p>
			<p class="small">{characterLine(i18n, character)}</p>
			<p class="small">{i18n.t('account.characterHint')}</p>
		</div>
	</div>
	{@render children?.()}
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
				{@const on = character.accessory === accessory}
				<label class="pill">
					<input
						type="radio"
						name="{id}-accessory"
						checked={on}
						onchange={() => pick({ accessory })}
					/>
					<span class="name">
						{#if on}<Icon name="check" small />{/if}{i18n.t(ACCESSORY_NAMES[accessory])}
					</span>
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
	<Button wide {busy} onclick={() => void save()}>
		{i18n.t(busy ? 'account.saving' : 'account.save')}
	</Button>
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
		gap: var(--ui-space-5);
		min-width: 0;
	}

	p {
		margin: 0;
	}

	/* The preview beside the player's name and what the character is. */
	.head {
		display: flex;
		align-items: center;
		gap: var(--ui-space-4);
	}

	.about {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: var(--ui-space-1);
		min-width: 0;
	}

	.about .name {
		overflow: hidden;
		font: var(--ui-text-heading);
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.small {
		color: var(--ui-muted);
		font: var(--ui-text-small);
	}

	fieldset {
		min-width: 0;
		margin: 0;
		padding: 0;
		border: 0;
	}

	fieldset:disabled {
		opacity: var(--ui-disabled);
	}

	/* Its title, and the color picked in quieter words after it. */
	legend {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0 var(--ui-space-2);
		margin-bottom: var(--ui-space-2);
		padding: 0;
		font: var(--ui-text-subheading);
	}

	.current {
		color: var(--ui-muted);
		font: var(--ui-text-body);
	}

	/* As many to a line as fit, onto as many lines as they need: none hidden off the side, with
	   room around each for its ring. */
	.swatches,
	.pills {
		display: flex;
		flex-wrap: wrap;
		gap: var(--ui-space-2);
		padding: var(--ui-space-2) 0 var(--ui-space-2) var(--ui-space-2);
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

	/* A finger's size, its color inside a faint edge that a dark one shows against the sheet. */
	.swatch {
		display: grid;
		place-items: center;
		width: var(--ui-size-touch);
		height: var(--ui-size-touch);
	}

	.dot {
		box-sizing: border-box;
		width: 100%;
		height: 100%;
		border-radius: 50%;
		box-shadow: inset 0 0 0 var(--ui-size-edge) rgb(var(--ui-text-rgb) / 35%);
	}

	/* The one look of what's picked: a ring out of its edge, as far out as the focus ring's. */
	input:checked + .dot {
		box-shadow:
			inset 0 0 0 var(--ui-size-edge) rgb(var(--ui-text-rgb) / 35%),
			0 0 0 var(--ui-size-ring-offset) var(--ui-sheet),
			0 0 0 calc(var(--ui-size-ring-offset) + var(--ui-size-ring)) var(--ui-selected);
	}

	/* A secondary button's look, each a small control's height: the one picked ringed as a swatch
	   is, its check before its name. */
	.pill .name {
		box-sizing: border-box;
		display: flex;
		align-items: center;
		gap: var(--ui-space-1);
		min-height: var(--ui-size-control-small);
		padding: 0 var(--ui-space-4);
		border-radius: var(--ui-radius-button-small);
		background: var(--ui-raised);
		color: var(--ui-text);
		font: var(--ui-text-option);
	}

	input:checked + .name {
		box-shadow:
			0 0 0 var(--ui-size-ring-offset) var(--ui-sheet),
			0 0 0 calc(var(--ui-size-ring-offset) + var(--ui-size-ring)) var(--ui-selected);
		font-weight: 700;
	}

	@media (pointer: coarse) {
		.pill .name {
			min-height: var(--ui-size-touch);
		}
	}

	@media (hover: hover) {
		.pill input:not(:checked):hover + .name {
			filter: brightness(1.08);
		}
	}

	input:focus + .dot,
	input:focus + .name {
		outline: var(--ui-size-ring) solid var(--ui-ring);
		outline-offset: var(--ui-size-ring-offset);
	}

	/* A click or a tap shows no ring, and the keyboard and a gamepad do, as on every button. Safari
	   before 15.4 has no :focus-visible and skips this rule, so it keeps the ring on every focus. */
	:global(html:not([data-gamepad])) input:focus:not(:focus-visible) + .dot,
	:global(html:not([data-gamepad])) input:focus:not(:focus-visible) + .name {
		outline: none;
	}

	.refused {
		color: var(--ui-danger-words);
		font: var(--ui-text-label);
	}
</style>
