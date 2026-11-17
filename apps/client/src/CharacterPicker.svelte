<script lang="ts">
	// "Your character", a step of "Your profile": a preview of the character as the plaza draws it,
	// which follows each pick at once, beside the player's name, what the character is in words and
	// what it's for; then what its holder puts under it, the avatar's choices; then its body's color,
	// what it wears on its head, its face and its neck, each or none, its body's pattern, and the
	// color of all it wears, each a group of radio buttons that wraps onto as many lines as it needs,
	// none hidden off the side. Nothing goes out until "Save", which saves it to the profile, and the
	// room the player is in is then told; once the server says it's saved, its holder takes the
	// player back, and saving what the profile has already sends nothing and goes back too. A refusal
	// says why under it, as any other failure does, and the step stays, or it shows as the
	// maintenance screen. The arrows pick within a group, as radios do, and Tab goes from one group
	// to the next; a controller's d-pad reaches every choice, and A picks it. The color of what it
	// wears waits while nothing worn shows it. It tells its holder the character it shows, as each
	// pick changes it, saved or not, so that the plaza dresses the player in it meanwhile, and that
	// it shows none as it goes.
	//
	// The player's coins show under their name, as the server's shop says them. What they can't wear
	// yet, in any group, carries its price by a coin where it's sold, or a padlock alone where a rank,
	// an achievement or an event earns it, which screen readers hear after its name, and can still be
	// picked, to try it on. The foot then follows every piece of the look the player doesn't own
	// (`characterFoot.ts`): "Save" where it's all theirs; where their coins pay for it, each piece by
	// its name and price and "Buy and wear for N coins", the same button, whose one press buys each in
	// turn, then saves the character and takes the player back, as "Save" does; else no button, and
	// each piece in the way with how many more coins it takes or how it's earned. A purchase refused
	// partway says why, keeps what was bought, and the button counts what's left; should the button go
	// meanwhile, the focus it had stays on the foot.
	import type { Session } from '@partydita/core';
	import { ACCENT_COLORS, BODY_COLORS } from '@partydita/plaza/characters';
	import {
		CHARACTER_ACCENTS,
		CHARACTER_BODIES,
		type Character,
		type PublicUser,
		type Shop,
	} from '@partydita/protocol';
	import { Button, FailureNote, Icon, type I18n } from '@partydita/ui';
	import type { Snippet } from 'svelte';
	import { buy, saveProfile, type Bought, type ProfileRefusal, type ProfileSave } from './account';
	import { buyInTurn, footOf, type FootPiece } from './characterFoot';
	import {
		characterChange,
		characterLine,
		COLOR_NAMES,
		PIECE_CHOICES,
		PIECE_TITLES,
		pieceOf,
		PIECES,
		showsAccent,
		startingCharacter,
		type Piece,
	} from './characterChoices';
	import { earnedLine, lockOf, lockWords as wordsOf, type Lock } from './characterLocks';
	import CharacterPreview from './CharacterPreview.svelte';
	import type { Step } from './maintenance';
	import Coins from './profile/Coins.svelte';
	import { coinsOf } from './profile/numbers';

	let {
		i18n,
		session,
		user,
		threeD,
		shop,
		onSaved,
		onBought,
		onStale,
		onTry,
		onMaintenance,
		children,
	}: {
		i18n: I18n;
		/** Keeps the session the change answers, and buys with it. */
		session: Pick<Session, 'replaceWith' | 'send'>;
		/** The player as the server last said: their id, name, and the character the profile has. */
		user: Pick<PublicUser, 'id' | 'name' | 'character'>;
		/** Whether the preview may draw in 3D: not where the plaza is off or fell back to 2D. */
		threeD: boolean;
		/** The player's coins and what they may wear, as the server says: none, all of it. */
		shop: Shop | undefined;
		/**
		 * The character it shows is saved, as the server answered, or the profile had it already: its
		 * holder takes the player back.
		 */
		onSaved: () => void;
		/** An item is bought: the shop as the server answered it, told even once this is gone. */
		onBought: (shop: Shop) => void;
		/** The shop was out of date, as bought elsewhere: its holder loads it again. */
		onStale: () => void;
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
	let refused = $state<ProfileRefusal | Extract<Bought, { kind: 'refused' }>['text']>();
	let failure = $state.raw<Extract<ProfileSave | Bought, { kind: 'note' }>>();
	// What the failure's "Try again" runs: the press it came from.
	let again = $state<() => void>(() => void save());
	// What the foot offers, from every piece of the look the player doesn't own.
	const foot = $derived(footOf(shop, character));
	// Whether the foot's button had the focus as it was pressed, until the next pick.
	let holding = false;

	// A new pick clears what the last press came to, its failure's "Try again" too, which would
	// otherwise buy what was picked then.
	const pick = (change: Partial<Character>) => {
		picked = { ...character, ...change };
		refused = undefined;
		failure = undefined;
		holding = false;
	};

	/** The lock on a choice of `part`, as the shop says: none where the player may wear it. */
	const lockOn = (part: 'body' | Piece | 'accent', name: string): Lock | undefined =>
		lockOf(shop, `${part}:${name}`);

	/** What a lock is in words, for screen readers, after the choice's name. */
	const lockWords = (lock: Lock): string => wordsOf(i18n, lock);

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
		again = () => void save();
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

	/** Buys each piece in turn, then saves the character, unless the player picked another meanwhile. */
	const buyAndWear = async (pieces: readonly FootPiece[]): Promise<void> => {
		if (busy) return;
		busy = true;
		refused = undefined;
		failure = undefined;
		again = press;
		const sent = picked;
		const answer = await buyInTurn(pieces, {
			buy: (item) => buy(session, item),
			onBought,
			stop: () => gone || picked !== sent,
		});
		busy = false;
		if (gone) return;
		// Bought, it saves what was bought, unless the player picked another look meanwhile, which its
		// foot then offers.
		if (answer.kind === 'bought') {
			if (picked === sent) void save();
		} else if (answer.kind === 'stale') onStale();
		else if (answer.kind === 'maintenance') onMaintenance(press);
		else if (answer.kind === 'refused') refused = answer.text;
		else if (answer.kind === 'note') failure = answer;
		// Stopped, as the player picked another look meanwhile: its foot says what it takes. Signed
		// out: the screen closes.
	};

	/** The one button's press: buying the pieces and wearing them, else saving the character. */
	const press = (): void => {
		holding = document.activeElement?.closest('.foot') != null;
		if (foot.kind === 'buy') void buyAndWear(foot.pieces);
		else if (foot.kind === 'save') void save();
	};

	// A focus left on nothing as the foot changes, as when its button went with a shop that came
	// again, goes to the foot, so that Tab and the d-pad go on from there: only where the button had
	// it, since a tap on a choice leaves the focus on nothing where the browser doesn't focus one.
	const keepFocus = (part: HTMLElement) => {
		void foot;
		const frame = requestAnimationFrame(() => {
			const page = part.ownerDocument;
			if (!holding || (page.activeElement !== null && page.activeElement !== page.body)) return;
			part.focus({ preventScroll: true });
		});
		return () => cancelAnimationFrame(frame);
	};
</script>

{#snippet swatch(
	group: string,
	label: string,
	color: string,
	checked: boolean,
	lock: Lock | undefined,
	onpick: () => void,
)}
	<label class="swatch">
		<input
			type="radio"
			name="{id}-{group}"
			{checked}
			aria-label={lock ? `${label}, ${lockWords(lock)}` : label}
			onchange={onpick}
		/>
		<span class="dot" style:background={color}></span>
		{#if lock?.kind === 'price'}
			<span class="badge price" aria-hidden="true">
				<Coins text={String(lock.price)} label="" size={12} />
			</span>
		{:else if lock}
			<span class="badge"><Icon name="lock" small /></span>
		{/if}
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
			{#if shop}
				<p class="coins">
					<Coins text={coinsOf(i18n, shop.coins)} label={coinsOf(i18n, shop.coins)} />
				</p>
			{/if}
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
					lockOn('body', body),
					() => pick({ body }),
				)}
			{/each}
		</div>
	</fieldset>
	{#each PIECES as piece (piece)}
		{@const worn = pieceOf(character, piece)}
		<fieldset>
			<legend>
				<span>{i18n.t(PIECE_TITLES[piece])}</span>
			</legend>
			<div class="pills">
				{#each PIECE_CHOICES[piece] as choice (choice.name)}
					{@const on = worn === choice.name}
					{@const lock = lockOn(piece, choice.name)}
					<label class="pill">
						<input
							type="radio"
							name="{id}-{piece}"
							checked={on}
							onchange={() => pick(choice.change)}
						/>
						<span class="name">
							{#if on}<Icon name="check" small />{/if}{i18n.t(choice.key)}
							{#if lock?.kind === 'price'}
								<span class="tag">
									<Coins text={String(lock.price)} label={lockWords(lock)} size={14} />
								</span>
							{:else if lock}
								<span class="tag">
									<Icon name="lock" small />
									<span class="words">{lockWords(lock)}</span>
								</span>
							{/if}
						</span>
					</label>
				{/each}
			</div>
		</fieldset>
	{/each}
	<fieldset disabled={!showsAccent(character)}>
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
					lockOn('accent', accent),
					() => pick({ accent }),
				)}
			{/each}
		</div>
	</fieldset>
	<div class="foot" tabindex="-1" {@attach keepFocus}>
		{#if foot.kind !== 'save'}
			<ul class="pieces">
				{#each foot.pieces as piece (piece.item)}
					<li>
						<span class="piece">{i18n.t(piece.name)}</span>
						{#if piece.lock.kind === 'price'}
							<Coins text={String(piece.lock.price)} label={lockWords(piece.lock)} size={14} />
						{:else}
							<span class="how">{earnedLine(i18n, piece.lock)}</span>
						{/if}
					</li>
				{/each}
			</ul>
		{/if}
		{#if foot.kind === 'blocked'}
			{#if foot.missing > 0}
				<p class="short">
					{foot.missing === 1
						? i18n.t('account.coinsShortOne')
						: i18n.t('account.coinsShort', { count: foot.missing })}
				</p>
			{/if}
		{:else}
			<!-- One button, saving or buying, so that the focus stays on it as a purchase changes it. -->
			<Button wide {busy} onclick={press}>
				{#if foot.kind === 'buy'}
					{i18n.t(busy ? 'account.buying' : 'account.buyAndWear', { count: foot.total })}
				{:else}
					{i18n.t(busy ? 'account.saving' : 'account.save')}
				{/if}
			</Button>
		{/if}
	</div>
	{#if refused}
		<p class="refused" role="alert">{i18n.t(refused)}</p>
	{:else if failure}
		<FailureNote {i18n} note={failure} onRetry={again} />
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

	.coins {
		display: flex;
		font: var(--ui-text-label);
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

	/* A choice's lock after its name, in quieter words: its price by a coin, or a padlock alone. */
	.tag {
		display: inline-flex;
		align-items: center;
		gap: var(--ui-space-1);
		color: var(--ui-muted);
		font: var(--ui-text-small);
	}

	/* A locked swatch's price by a coin, or its padlock, at its corner, on the sheet's color so that
	   any color shows it. */
	.badge {
		position: absolute;
		right: calc(var(--ui-space-1) * -1);
		bottom: calc(var(--ui-space-1) * -1);
		display: grid;
		place-items: center;
		border-radius: var(--ui-radius-chip);
		background: var(--ui-sheet);
		color: var(--ui-text);
		font: var(--ui-text-small);
		pointer-events: none;
	}

	.price {
		padding: 0 var(--ui-space-1);
	}

	/* The pieces the look waits for, each by its name, then "Save" or "Buy and wear", or how many
	   more coins they take. */
	.foot {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-2);
		border-radius: var(--ui-radius-button-small);
	}

	.foot:focus {
		outline: var(--ui-size-ring) solid var(--ui-ring);
		outline-offset: var(--ui-size-ring-offset);
	}

	:global(html:not([data-gamepad])) .foot:focus:not(:focus-visible) {
		outline: none;
	}

	.pieces {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-1);
		margin: 0;
		padding: 0;
		list-style: none;
	}

	/* Its name, then its price or how it's earned, under it where the line is short. */
	.pieces li {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0 var(--ui-space-2);
		color: var(--ui-muted);
		font: var(--ui-text-body);
	}

	.piece {
		color: var(--ui-text);
		font: var(--ui-text-label);
	}

	.short {
		color: var(--ui-muted);
		font: var(--ui-text-body);
	}

	/* For screen readers only. */
	.words {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip: rect(0 0 0 0);
		white-space: nowrap;
	}
</style>
