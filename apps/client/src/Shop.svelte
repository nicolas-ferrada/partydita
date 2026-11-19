<script lang="ts">
	// The Shop, a step of "Your profile", where every piece the character wears and every gesture of
	// the plaza is tried on and bought, laid out as `ShopFrame` lays it out on each page: at its top,
	// a preview of the character as the plaza draws it, which follows each pick at once, beside the
	// player's name, their coins, as the server's shop says them, and what the character is in words;
	// under it, six tabs, the character's colors, its head, its face, its neck, its pattern, and the
	// gestures; the tab's choices, the only part that scrolls, with what its holder puts after them,
	// the avatar's choices; and at its foot, a line and one button. Each tab's choices are a group of
	// radio buttons that wraps onto as many lines as it needs, none hidden off the side: the colors'
	// two, the body's and the one of all it wears, which waits while nothing worn shows it; a piece's;
	// or the gestures. The tabs are a group of radio buttons too: the arrows go from one to the next,
	// and Tab from the tabs to the choices and on to the foot. A controller's d-pad reaches every
	// choice, A picks it, and its shoulder buttons go to the tab before or after, from anywhere in the
	// Shop, the focus on that tab.
	//
	// What the player can't wear or make yet carries its price by a coin where it's sold, or a padlock
	// alone where a rank, an achievement or an event earns it, which screen readers hear after its
	// name, and can still be picked, to try it on. A piece picked shows on the preview, and its holder
	// is told the character it shows, as each pick changes it, saved or not, so that the plaza dresses
	// the player in it meanwhile, and that it shows none as it goes; a gesture picked, or picked again,
	// plays on the preview from its start (`shopGesture.ts`), and is told too, for the plaza to play it
	// on the player. Nothing goes out until the foot's button.
	//
	// The foot follows the tab (`shopFoot.ts`). On a piece's tab, every piece of the look the player
	// doesn't own: "Save" where it's all theirs, which saves it to the profile, and the room the player
	// is in is then told; where their coins pay for it, each piece by its name and price and "Buy and
	// wear for N coins", the same button, whose one press buys each in turn, then saves the character;
	// else no button, each piece in the way by its price or its padlock, how the tab's earned pieces
	// are had, or the first's on a tab with none, and how many more coins the look takes.
	// Once the server says it's saved, its holder takes the player back, and saving what the profile
	// has already sends nothing and goes back too. On the gestures' tab, the gesture picked: "Buy for N
	// coins", which buys it, with the shop's store, so that the gestures' sheet has it at once; else how
	// it's earned or how many more coins it takes; and nothing where it's the player's. A refusal or a
	// failure says why in the foot's line, keeps what was bought, and the button, which counts what's
	// left, tries again; or it shows as the maintenance screen. Should the button go meanwhile, the
	// focus it had stays on the foot.
	import type { Session } from '@partydita/core';
	import { ACCENT_COLORS, BODY_COLORS } from '@partydita/plaza/characters';
	import {
		CHARACTER_ACCENTS,
		CHARACTER_BODIES,
		PLAZA_GESTURES,
		type Character,
		type PlazaGesture,
		type PublicUser,
		type Shop,
	} from '@partydita/protocol';
	import { Button, Icon, PAD_PRESS, type I18n, type PadButton } from '@partydita/ui';
	import { tick, untrack, type Snippet } from 'svelte';
	import { saveProfile, type Bought, type ProfileRefusal, type ProfileSave } from './account';
	import {
		characterChange,
		characterLine,
		COLOR_NAMES,
		PIECE_CHOICES,
		PIECE_TITLES,
		pieceOf,
		showsAccent,
		startingCharacter,
	} from './characterChoices';
	import { earnedLine, lockOf, lockWords as wordsOf, type Lock } from './characterLocks';
	import CharacterPreview from './CharacterPreview.svelte';
	import type { Step } from './maintenance';
	import { GESTURE_WORDS } from './plazaMoments';
	import Coins from './profile/Coins.svelte';
	import { coinsOf } from './profile/numbers';
	import { buyInTurn, earnedToSay, shopFoot, type FootPiece } from './shopFoot';
	import ShopFrame from './ShopFrame.svelte';
	import { firstPick, pickGesture, type GesturePick } from './shopGesture';
	import { nextTab, SHOP_TABS, TAB_TITLES, type ShopTab } from './shopTabs';

	let {
		i18n,
		session,
		user,
		threeD,
		shop,
		buy,
		onSaved,
		onSpent,
		onTry,
		onPlay,
		onMaintenance,
		opensOn = 'colors',
		picks,
		children,
	}: {
		i18n: I18n;
		/** Keeps the session a save answers. */
		session: Pick<Session, 'replaceWith' | 'send'>;
		/** The player as the server last said: their id, name, and the character the profile has. */
		user: Pick<PublicUser, 'id' | 'name' | 'character'>;
		/** Whether the preview may draw in 3D: not where the plaza is off or fell back to 2D. */
		threeD: boolean;
		/** The player's coins and what they may wear and make, as the server says: none, all of it. */
		shop: Shop | undefined;
		/**
		 * Buys an item with the player's coins, the shop changing with what the server answers, and
		 * coming again where it was out of date.
		 */
		buy: (item: string) => Promise<Bought>;
		/**
		 * The character it shows is saved, as the server answered, or the profile had it already: its
		 * holder takes the player back.
		 */
		onSaved: () => void;
		/** Coins were spent, told even once this is gone: what says them elsewhere is out of date. */
		onSpent: () => void;
		/** The character it shows, picked or as saved, on each change, and null as it goes. */
		onTry: (character: Character | null) => void;
		/** A gesture picked, or picked again: its holder plays it on the player in the plaza. */
		onPlay: (gesture: PlazaGesture) => void;
		/** A press met the server's maintenance: its screen's "Try again" runs `step` again. */
		onMaintenance: (step: Step) => void;
		/** The tab it opens on. */
		opensOn?: ShopTab;
		/** The gesture picked as it opens, which the gestures' tab offers. */
		picks?: PlazaGesture | undefined;
		/** What goes after the tab's choices, as the avatar's. */
		children?: Snippet;
	} = $props();

	const id = $props.id();
	let tab = $state<ShopTab>(untrack(() => opensOn));
	// What the player picked, until it's saved: the profile's character shows otherwise.
	let picked = $state.raw<Character>();
	const character = $derived(picked ?? startingCharacter(user));
	// The gesture the player last picked, which the gestures' tab offers and the preview plays, each
	// pick from its start.
	let chosen = $state.raw<GesturePick>(untrack(() => firstPick(picks ?? null)));
	const gesture = $derived(chosen.gesture ?? undefined);
	let busy = $state(false);
	let refused = $state<ProfileRefusal | Extract<Bought, { kind: 'refused' }>['text']>();
	let failure = $state.raw<Extract<ProfileSave | Bought, { kind: 'note' }>>();
	// What the foot offers on the tab that shows.
	const offer = $derived(shopFoot(tab, shop, character, gesture));
	// The pieces the foot names, each with its price or its padlock.
	const pieces = $derived(
		offer.kind === 'buy' || offer.kind === 'blocked'
			? offer.pieces
			: offer.kind === 'buyGesture'
				? [offer.piece]
				: [],
	);
	// Those of them no coins buy that the foot says how to get: the tab's, or else the first.
	const earned = $derived(earnedToSay(tab, pieces));
	// Whether the foot's button had the focus as it was pressed, until the next pick.
	let holding = false;

	/** What the last press came to is no longer what the foot is about. */
	const fresh = () => {
		refused = undefined;
		failure = undefined;
		holding = false;
	};

	// A new pick clears what the last press came to.
	const pick = (change: Partial<Character>) => {
		picked = { ...character, ...change };
		fresh();
	};

	/** Picks a gesture, again too: the preview plays it from its start, and the plaza on the player. */
	const play = (choice: PlazaGesture) => {
		chosen = pickGesture(chosen, choice);
		onPlay(choice);
	};

	const pickOne = (choice: PlazaGesture) => {
		fresh();
		play(choice);
	};

	/** Another tab: its foot is its own, and what the last press came to is no longer said. */
	const show = (next: ShopTab) => {
		tab = next;
		fresh();
	};

	/** The lock on a choice of `part`, as the shop says: none where the player may have it. */
	const lockOn = (part: string, name: string): Lock | undefined => lockOf(shop, `${part}:${name}`);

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
	const buyAndWear = async (bought: readonly FootPiece[]): Promise<void> => {
		if (busy) return;
		busy = true;
		refused = undefined;
		failure = undefined;
		const sent = picked;
		const answer = await buyInTurn(bought, {
			buy,
			onBought: () => onSpent(),
			stop: () => gone || picked !== sent,
		});
		busy = false;
		if (gone) return;
		// Bought, it saves what was bought, unless the player picked another look meanwhile, which its
		// foot then offers.
		if (answer.kind === 'bought') {
			if (picked === sent) void save();
		} else if (answer.kind === 'maintenance') onMaintenance(press);
		else if (answer.kind === 'refused') refused = answer.text;
		else if (answer.kind === 'note') failure = answer;
		// Stopped, as the player picked another look meanwhile: its foot says what it takes. Out of
		// date: the shop comes again, and its foot says what's left. Signed out: the screen closes.
	};

	/** Buys a gesture, which the shop then says is the player's, here and in the gestures' sheet. */
	const buyGesture = async (item: string): Promise<void> => {
		if (busy) return;
		busy = true;
		refused = undefined;
		failure = undefined;
		const answer = await buy(item);
		busy = false;
		if (answer.kind === 'bought') onSpent();
		if (gone) return;
		if (answer.kind === 'maintenance') onMaintenance(press);
		else if (answer.kind === 'refused') refused = answer.text;
		else if (answer.kind === 'note') failure = answer;
		// Out of date: the shop comes again, and the foot says what it says then. Signed out: the
		// screen closes.
	};

	/** The one button's press: buying what the foot offers, else saving the character. */
	const press = (): void => {
		holding = document.activeElement?.closest('.foot') != null;
		if (offer.kind === 'buy') void buyAndWear(offer.pieces);
		else if (offer.kind === 'buyGesture') void buyGesture(offer.piece.item);
		else if (offer.kind === 'save') void save();
	};

	// A focus left on nothing as the foot changes, as when its button went with a shop that came
	// again, goes to the foot, so that Tab and the d-pad go on from there: only where the button had
	// it, since a tap on a choice leaves the focus on nothing where the browser doesn't focus one.
	const keepFocus = (part: HTMLElement) => {
		void offer;
		const frame = requestAnimationFrame(() => {
			const page = part.ownerDocument;
			if (!holding || (page.activeElement !== null && page.activeElement !== page.body)) return;
			part.focus({ preventScroll: true });
		});
		return () => cancelAnimationFrame(frame);
	};

	// A controller's shoulder buttons go to the tab before or after, from any of the Shop's controls,
	// whose press comes through here on its way to them, the focus then on that tab.
	const shoulders = (root: HTMLElement) => {
		const take = (event: Event): void => {
			const pressed = (event as CustomEvent<PadButton>).detail;
			if (pressed !== 'lb' && pressed !== 'rb') return;
			event.preventDefault();
			show(nextTab(tab, pressed === 'rb' ? 1 : -1));
			void tick().then(() => {
				root.querySelector<HTMLInputElement>(`input[name="${id}-tab"]:checked`)?.focus();
			});
		};
		root.addEventListener(PAD_PRESS, take, true);
		return () => root.removeEventListener(PAD_PRESS, take, true);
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

<!-- A choice's name, its check before it where it's picked, and its lock after it. Picked again, as
     a gesture to play once more, `onagain`. -->
{#snippet pill(
	group: string,
	label: string,
	checked: boolean,
	lock: Lock | undefined,
	onpick: () => void,
	onagain?: () => void,
)}
	<label class="pill">
		<input
			type="radio"
			name="{id}-{group}"
			{checked}
			onchange={onpick}
			onclick={checked ? onagain : undefined}
		/>
		<span class="name">
			{#if checked}<Icon name="check" small />{/if}{label}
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
{/snippet}

{#snippet top()}
	<div class="head">
		<CharacterPreview
			label={i18n.t('account.characterPreview')}
			id={user.id}
			{character}
			{threeD}
			gesture={chosen.gesture}
			gestureKey={chosen.key}
		/>
		<div class="about">
			<p class="name">{user.name}</p>
			{#if shop}
				<p class="coins">
					<Coins text={coinsOf(i18n, shop.coins)} label={coinsOf(i18n, shop.coins)} />
				</p>
			{/if}
			<p class="small">{characterLine(i18n, character)}</p>
		</div>
	</div>
{/snippet}

{#snippet tabs()}
	<div class="tabs" role="radiogroup" aria-label={i18n.t('shop.title')}>
		{#each SHOP_TABS as each (each)}
			<label class="tab">
				<input type="radio" name="{id}-tab" checked={tab === each} onchange={() => show(each)} />
				<span class="face">{i18n.t(TAB_TITLES[each])}</span>
			</label>
		{/each}
	</div>
{/snippet}

{#snippet list()}
	{#if tab === 'colors'}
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
	{:else if tab === 'gestures'}
		<fieldset>
			<legend class="words">{i18n.t('moments.gestures')}</legend>
			<div class="pills">
				{#each PLAZA_GESTURES as each (each)}
					{@render pill(
						'gesture',
						i18n.t(GESTURE_WORDS[each]),
						gesture === each,
						lockOn('gesture', each),
						() => pickOne(each),
						() => play(each),
					)}
				{/each}
			</div>
		</fieldset>
	{:else}
		{@const piece = tab}
		{@const worn = pieceOf(character, piece)}
		<fieldset>
			<legend class="words">{i18n.t(PIECE_TITLES[piece])}</legend>
			<div class="pills">
				{#each PIECE_CHOICES[piece] as choice (choice.name)}
					{@render pill(
						piece,
						i18n.t(choice.key),
						worn === choice.name,
						lockOn(piece, choice.name),
						() => pick(choice.change),
					)}
				{/each}
			</div>
		</fieldset>
	{/if}
	{#if children}
		<div class="after">{@render children()}</div>
	{/if}
{/snippet}

{#snippet foot()}
	<div class="foot" tabindex="-1" {@attach keepFocus}>
		<!-- One line, which keeps its place while it says nothing: what the button buys, or why the
		     last press didn't. -->
		<div class="line">
			{#if refused}
				<p class="refused" role="alert">{i18n.t(refused)}</p>
			{:else if failure}
				<p class="refused" role="alert">{i18n.t(failure.text)}</p>
			{:else if pieces.length > 0}
				<p class="pieces">
					{#each pieces as piece (piece.item)}
						<span class="piece">
							{i18n.t(piece.name)}
							{#if piece.lock.kind === 'price'}
								<Coins text={String(piece.lock.price)} label={lockWords(piece.lock)} size={14} />
							{:else}
								<Icon name="lock" small />
							{/if}
						</span>
					{/each}
				</p>
			{/if}
		</div>
		<!-- The button, or in its place, as tall as it, how what's in the way is had. -->
		<div class={{ action: true, says: offer.kind === 'blocked' }}>
			{#if offer.kind === 'blocked'}
				<p class="short">
					{#each earned as piece (piece.item)}
						<span>{earnedLine(i18n, piece.lock)}</span>
					{/each}
					{#if offer.missing > 0}
						<span>
							{offer.missing === 1
								? i18n.t('account.coinsShortOne')
								: i18n.t('account.coinsShort', { count: offer.missing })}
						</span>
					{/if}
				</p>
			{:else if offer.kind !== 'none'}
				<!-- One button, saving or buying, so that the focus stays on it as a purchase changes it. -->
				<Button wide {busy} onclick={press}>
					{#if offer.kind === 'buy'}
						{i18n.t(busy ? 'account.buying' : 'account.buyAndWear', { count: offer.total })}
					{:else if offer.kind === 'buyGesture'}
						{i18n.t(busy ? 'account.buying' : 'account.buyFor', { count: offer.price })}
					{:else}
						{i18n.t(busy ? 'account.saving' : 'account.save')}
					{/if}
				</Button>
			{/if}
		</div>
	</div>
{/snippet}

<section class="shop" aria-busy={busy} {@attach shoulders}>
	<ShopFrame at={tab} {top} {tabs} {list} {foot} />
</section>

<style>
	.shop {
		display: flex;
		flex: 1 1 auto;
		flex-direction: column;
		min-width: 0;
	}

	p {
		margin: 0;
	}

	/* The preview beside the player's name, their coins and what the character is; in a narrow
	   column, one under the other. */
	.head {
		display: flex;
		flex-direction: var(--shop-top);
		align-items: center;
		gap: var(--ui-space-2) var(--ui-space-4);
	}

	.head :global(.preview) {
		width: var(--shop-preview-width);
		height: var(--shop-preview-height);
	}

	.about {
		display: flex;
		flex: 1;
		flex-direction: column;
		align-self: stretch;
		justify-content: center;
		gap: var(--ui-space-1);
		min-width: 0;
	}

	.about .name {
		display: var(--shop-name);
		overflow: hidden;
		font: var(--ui-text-heading);
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.small {
		display: var(--shop-words);
		color: var(--ui-muted);
		font: var(--ui-text-small);
	}

	.coins {
		display: flex;
		font: var(--ui-text-label);
	}

	/* The tabs, side by side, each as wide as its name and sharing what's left, on as many lines as
	   they need; the one that shows filled in the primary's yellow with ink words, as a segmented
	   choice's. */
	.tabs {
		box-sizing: border-box;
		display: flex;
		flex-wrap: wrap;
		gap: var(--ui-space-1);
		padding: var(--ui-space-1);
		border-radius: var(--ui-radius-segmented);
		background: var(--ui-surface);
		box-shadow: inset 0 0 0 var(--ui-size-edge-thin) var(--ui-raised);
	}

	.tab {
		position: relative;
		display: flex;
		flex: 1 1 auto;
		cursor: pointer;
		/* No double-tap zoom, so a tap picks at once. */
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	.face {
		box-sizing: border-box;
		display: flex;
		flex: 1;
		align-items: center;
		justify-content: center;
		min-height: var(--ui-size-control-small);
		padding: 0 var(--ui-space-1);
		border-radius: var(--ui-radius-segment);
		color: var(--ui-muted);
		font: var(--ui-text-tab);
		white-space: nowrap;
	}

	@media (pointer: coarse) {
		.face {
			min-width: var(--ui-size-touch);
			min-height: var(--ui-size-touch);
		}
	}

	@media (hover: hover) {
		.tab input:not(:checked):hover + .face {
			background: rgb(var(--ui-raised-rgb) / 50%);
		}
	}

	.tab input:checked + .face {
		background: var(--ui-primary);
		color: var(--ui-ink);
	}

	fieldset {
		min-width: 0;
		margin: 0;
		padding: 0;
		border: 0;
	}

	fieldset + fieldset {
		margin-top: var(--ui-space-4);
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

	/* As many to a line as fit, onto as many lines as they need: none hidden off the side. */
	.swatches,
	.pills {
		display: flex;
		flex-wrap: wrap;
		gap: var(--ui-space-2);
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

	.pill input:checked + .name {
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
	input:focus + .name,
	input:focus + .face {
		outline: var(--ui-size-ring) solid var(--ui-ring);
		outline-offset: var(--ui-size-ring-offset);
	}

	/* A click or a tap shows no ring, and the keyboard and a gamepad do, as on every button. Safari
	   before 15.4 has no :focus-visible and skips this rule, so it keeps the ring on every focus. */
	:global(html:not([data-gamepad])) input:focus:not(:focus-visible) + .dot,
	:global(html:not([data-gamepad])) input:focus:not(:focus-visible) + .name,
	:global(html:not([data-gamepad])) input:focus:not(:focus-visible) + .face {
		outline: none;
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

	/* What its holder puts after the tab's choices, a step of the spacing further down. */
	.after {
		margin-top: var(--ui-space-5);
	}

	/* Its line over its button, or in one line, the button first, as the frame lays it out. */
	.foot {
		display: flex;
		flex-direction: var(--shop-foot);
		gap: var(--ui-space-2) var(--ui-space-4);
		border-radius: var(--ui-radius-button-small);
	}

	.foot:focus {
		outline: var(--ui-size-ring) solid var(--ui-ring);
		outline-offset: var(--ui-size-ring-offset);
	}

	:global(html:not([data-gamepad])) .foot:focus:not(:focus-visible) {
		outline: none;
	}

	/* A line of the body's height, even with nothing in it, so that nothing moves as it fills. */
	.line {
		display: flex;
		flex: 1 1 0;
		align-items: center;
		min-width: 0;
		min-height: 1.45em;
		font: var(--ui-text-body);
	}

	/* Each piece by its name, then its price or its padlock, as many to the line as fit. */
	.pieces {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0 var(--ui-space-3);
	}

	.piece {
		display: inline-flex;
		align-items: center;
		gap: var(--ui-space-1);
		color: var(--ui-text);
		font: var(--ui-text-label);
	}

	.refused {
		color: var(--ui-danger-words);
		font: var(--ui-text-label);
	}

	/* The button's place, as tall as it, which what's said in its place stands in the middle of: a
	   control's height, or a small one's where the frame says the page is that short. */
	.action {
		display: flex;
		flex: none;
		flex-direction: column;
		justify-content: center;
		min-height: var(--shop-button);
	}

	/* What's said in the button's place shares a line with the foot's line, each wrapping in its half. */
	.says {
		flex: 1 1 0;
		min-width: 0;
	}

	.action :global(button) {
		min-height: var(--shop-button);
	}

	.short {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-1);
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
