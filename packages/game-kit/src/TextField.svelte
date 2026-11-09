<script lang="ts">
	// A game's text field, as the production client draws its fields (Material 3's filled field): a
	// translucent box with its label inside, which rises as the field takes the focus or holds words,
	// its hint while it's empty, an icon before it and a mark after it where the game shows one, and
	// a line under it that helps, or says what's wrong. Ringed while it has the focus, which the
	// production client doesn't draw, so the keyboard and a gamepad show where they are.
	//
	// It holds no more than the longest length the game gives it, counted as the server counts it.
	// Accents and ñ come from the device's keyboard, often as a word or a letter being composed:
	// nothing writes into the field until it's done, since doing so cuts or doubles letters on a
	// phone's keyboard, and what it hands on meanwhile is cut to fit, at a whole letter.
	import type { HTMLInputAttributes } from 'svelte/elements';
	import Icon from './Icon.svelte';
	import type { IconShape } from './icons';
	import { fitText } from './textLimit';

	let {
		value = $bindable(''),
		max,
		label,
		hint,
		helper,
		error,
		lead,
		mark,
		sky = false,
		disabled = false,
		id: given,
		autocorrect,
		spellcheck,
		capitalize,
		enterkey,
		onenter,
		oninput,
		input = $bindable(),
	}: {
		/** What it holds. */
		value?: string;
		/** The longest it holds, in UTF-16 code units, from the protocol. */
		max: number;
		/** Its name, inside it, rising as it takes the focus or holds words. */
		label?: string;
		/** What it shows while empty: with a label, only while it has the focus. */
		hint?: string;
		/** A line under it that helps. */
		helper?: string;
		/** What's wrong with what it holds, in the helper's place, or undefined while nothing is. */
		error?: string | undefined;
		/** An icon before it. */
		lead?: IconShape;
		/** A mark after it, as one that says it's fine. */
		mark?: IconShape;
		/** Its label and its icon in sky, as a player's own category. */
		sky?: boolean;
		/** Can't be typed in now: dimmed, and out of the keyboard's and a gamepad's reach. */
		disabled?: boolean;
		/** Its input's id, for a label of the game's own. */
		id?: string;
		/** Whether the device's keyboard corrects words. Unset, the browser's way. */
		autocorrect?: boolean;
		/** Whether the browser marks misspelled words, and some keyboards suggest. */
		spellcheck?: boolean;
		/** Which letters the device's keyboard writes in capitals. */
		capitalize?: HTMLInputAttributes['autocapitalize'];
		/** What the phone keyboard's Enter key says, as "next", "done" or "send". */
		enterkey?: HTMLInputAttributes['enterkeyhint'];
		/** Enter was pressed, with no word being composed. */
		onenter?: (event: KeyboardEvent) => void;
		/** The player changed what it holds. */
		oninput?: (value: string) => void;
		/** Its input, for the game to focus or select, while it's on the page. */
		input?: HTMLInputElement | undefined;
	} = $props();

	const own = $props.id();
	const id = $derived(given ?? own);
	const said = $derived(error ?? helper);

	// While a word or a letter is being composed, its letters are the keyboard's.
	let composing = false;
	// What it last handed on, to tell the game's own change apart from the player's.
	let handed = '';

	const handOn = (text: string): void => {
		const fitted = fitText(text, max);
		if (fitted === handed && fitted === value) return;
		handed = fitted;
		value = fitted;
		oninput?.(fitted);
	};

	// Where a browser lets a composition end past the longest length, it's cut there once it's done.
	const fit = (field: HTMLInputElement): void => {
		if (field.value.length <= max) return;
		const at = field.selectionStart;
		field.value = fitText(field.value, max);
		const caret = Math.min(at ?? field.value.length, field.value.length);
		field.setSelectionRange(caret, caret);
	};

	// What the game puts in it, as a draft it brings back or a field it empties, goes in at once,
	// unless a word is being composed: then once it's done.
	$effect(() => {
		const next = value;
		if (!input || composing || input.value === next) return;
		input.value = next;
		handed = next;
	});

	const typed = (event: Event & { currentTarget: HTMLInputElement }): void => {
		const field = event.currentTarget;
		// The game changed it while a word was being composed: that word goes as it ends.
		if (composing && value !== handed) return;
		if (!(event instanceof InputEvent && event.isComposing)) fit(field);
		handOn(field.value);
	};

	const composed = (event: CompositionEvent & { currentTarget: HTMLInputElement }): void => {
		composing = false;
		const field = event.currentTarget;
		// The game changed it meanwhile: the game's wins.
		if (value !== handed) {
			field.value = value;
			handed = value;
			return;
		}
		fit(field);
		handOn(field.value);
	};

	// Safari tells the Enter that ends a composition after it ends, by its key code alone.
	const onkeydown = (event: KeyboardEvent): void => {
		if (event.key !== 'Enter' || event.isComposing || event.keyCode === 229 || !onenter) return;
		event.preventDefault();
		onenter(event);
	};
</script>

<div class={{ field: true, sky, disabled, wrong: error !== undefined }}>
	<label class={{ box: true, risen: value !== '' }}>
		{#if lead}
			<span class="side"><Icon icon={lead} size={20} /></span>
		{/if}
		<span
			class={{
				words: true,
				labelled: label !== undefined,
				leading: lead !== undefined,
				marked: mark !== undefined,
			}}
		>
			{#if label !== undefined}
				<span class="label">{label}</span>
			{/if}
			<input
				{id}
				type="text"
				maxlength={max}
				placeholder={hint}
				autocomplete="off"
				autocorrect={autocorrect === undefined ? undefined : autocorrect ? 'on' : 'off'}
				{spellcheck}
				autocapitalize={capitalize}
				enterkeyhint={enterkey}
				aria-invalid={error !== undefined ? 'true' : undefined}
				aria-describedby={said !== undefined ? `${id}-said` : undefined}
				{disabled}
				{onkeydown}
				oninput={typed}
				oncompositionstart={() => (composing = true)}
				oncompositionend={composed}
				bind:this={input}
			/>
		</span>
		{#if mark}
			<span class="side mark"><Icon icon={mark} /></span>
		{/if}
	</label>
	{#if said !== undefined}
		<p id="{id}-said" class="said">{said}</p>
	{/if}
</div>

<style>
	/* As wide as what holds it, beside a button too. */
	.field {
		box-sizing: border-box;
		width: 100%;
		min-width: 0;
	}

	.box {
		display: flex;
		align-items: center;
		height: 56px;
		border-radius: 16px;
		background: rgb(255 255 255 / 10%);
		cursor: text;
	}

	@media (hover: hover) {
		.box:hover:not(:focus-within) {
			background: rgb(255 255 255 / 14%);
		}

		.disabled .box:hover {
			background: rgb(255 255 255 / 10%);
		}
	}

	.box:focus-within {
		outline: 2px solid var(--kit-pink);
		outline-offset: -2px;
	}

	.disabled .box {
		cursor: default;
	}

	/* Where the words go, between the icons: 16px in from the box's ends, and 4px from an icon's
	   48px, as Material 3 sets them. */
	.words {
		--start: 16px;
		--end: 16px;
		position: relative;
		display: flex;
		flex: 1;
		min-width: 0;
		height: 100%;
	}

	.words.leading {
		--start: 4px;
	}

	.words.marked {
		--end: 4px;
	}

	input {
		box-sizing: border-box;
		flex: 1;
		min-width: 0;
		height: 100%;
		margin: 0;
		padding: 0 var(--end) 0 var(--start);
		border: 0;
		border-radius: 16px;
		outline: none;
		background: transparent;
		color: #fff;
		/* 16px or more, so that iOS doesn't zoom the page in as the field takes the focus. */
		font: inherit;
		font-size: 16px;
		line-height: 24px;
		letter-spacing: 0.5px;
	}

	.labelled input {
		padding-top: 24px;
		padding-bottom: 8px;
	}

	input::placeholder {
		color: var(--kit-on-surface-variant);
		opacity: 1;
	}

	/* With a label, the hint shows only while the label has risen for the player to type. */
	.labelled input:not(:focus)::placeholder {
		color: transparent;
	}

	.disabled input {
		color: rgb(var(--kit-on-surface-rgb) / 38%);
	}

	/* Resting where the words go, and risen to the box's top at three quarters of its size, as the
	   field takes the focus or holds words, as wide there as the words' room. */
	.label {
		position: absolute;
		top: 16px;
		left: var(--start);
		width: calc(100% - var(--start) - var(--end));
		overflow: hidden;
		color: var(--kit-muted);
		font-size: 16px;
		line-height: 24px;
		letter-spacing: 0.5px;
		white-space: nowrap;
		text-overflow: ellipsis;
		transform-origin: left top;
		transition: transform 167ms cubic-bezier(0.4, 0, 0.2, 1);
		pointer-events: none;
	}

	.box:focus-within .label,
	.risen .label {
		width: calc((100% - var(--start) - var(--end)) / 0.75);
		transform: translateY(-8px) scale(0.75);
	}

	.side {
		display: flex;
		flex: none;
		align-items: center;
		justify-content: center;
		width: 48px;
		height: 100%;
		color: var(--kit-on-surface-variant);
	}

	.sky .label,
	.sky .side:not(.mark) {
		color: var(--kit-sky);
	}

	.disabled .mark,
	.disabled:not(.sky) .side {
		color: rgb(var(--kit-on-surface-rgb) / 38%);
	}

	.said {
		margin: 4px 0 0;
		padding: 0 16px;
		color: var(--kit-on-surface-variant);
		font-size: 12px;
		line-height: 16px;
		letter-spacing: 0.4px;
	}

	.wrong .said {
		color: var(--kit-error);
	}

	.disabled:not(.wrong) .said {
		color: rgb(var(--kit-on-surface-rgb) / 38%);
	}

	@media (prefers-reduced-motion: reduce) {
		.label {
			transition: none;
		}
	}
</style>
