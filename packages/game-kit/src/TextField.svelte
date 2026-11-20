<script lang="ts">
	// A game's text field, in the design system's field: its label over it, a sunken box edged in the
	// theme's border, its hint while it's empty, an icon before its words and a mark after them where
	// the game shows one, and a line under it that helps, or says what's wrong. Ringed while it has
	// the focus, so the keyboard and a gamepad show where they are, and faded as anything that can't
	// be used while it can't be typed in.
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
		/** Its name, over it. */
		label?: string;
		/** What it shows while empty. */
		hint?: string;
		/** A line under it that helps. */
		helper?: string;
		/** What's wrong with what it holds, in the helper's place, or undefined while nothing is. */
		error?: string | undefined;
		/** An icon before it. */
		lead?: IconShape;
		/** A mark after it, as one that says it's fine, in the theme's success. */
		mark?: IconShape;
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

<div class={{ field: true, disabled, wrong: error !== undefined }}>
	<!-- The whole of it takes a tap, its label and its icons included, for the input. -->
	<label class="whole">
		{#if label !== undefined}
			<span class="label">{label}</span>
		{/if}
		<span class="box">
			{#if lead}
				<span class="side"><Icon icon={lead} size={20} /></span>
			{/if}
			<input
				{id}
				class={{ leading: lead !== undefined, marked: mark !== undefined }}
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
			{#if mark}
				<span class="side mark"><Icon icon={mark} /></span>
			{/if}
		</span>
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

	.whole {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-2);
		cursor: text;
	}

	.label {
		overflow: hidden;
		font: var(--ui-text-label);
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.box {
		box-sizing: border-box;
		display: flex;
		align-items: center;
		height: var(--ui-size-control);
		border-radius: var(--ui-radius-field);
		background: var(--ui-sunken);
		box-shadow: inset 0 0 0 var(--ui-size-edge) var(--ui-border);
	}

	@media (hover: hover) {
		.field:not(.disabled) .box:hover:not(:focus-within) {
			background-image: linear-gradient(rgb(var(--ui-text-rgb) / 4%), rgb(var(--ui-text-rgb) / 4%));
		}
	}

	/* The focus's ring, whenever it takes typing, as browsers show a field's focus. */
	.box:focus-within {
		outline: var(--ui-size-ring) solid var(--ui-ring);
		outline-offset: var(--ui-size-ring-offset);
	}

	/* What's wrong edges it in danger, besides the words under it that say so. */
	.wrong .box {
		box-shadow: inset 0 0 0 var(--ui-size-edge) var(--ui-danger);
	}

	/* Its words, 16px in from the box's ends, and 4px from an icon. */
	input {
		box-sizing: border-box;
		flex: 1;
		min-width: 0;
		height: 100%;
		margin: 0;
		padding: 0 var(--ui-space-4);
		border: 0;
		border-radius: var(--ui-radius-field);
		outline: none;
		background: transparent;
		color: var(--ui-text);
		/* 16px or more, so that iOS doesn't zoom the page in as the field takes the focus. */
		font: var(--ui-text-field);
	}

	input.leading {
		padding-left: var(--ui-space-1);
	}

	input.marked {
		padding-right: var(--ui-space-1);
	}

	input::placeholder {
		color: var(--ui-muted);
		opacity: 1;
	}

	.side {
		display: flex;
		flex: none;
		align-items: center;
		justify-content: center;
		width: var(--ui-size-touch);
		height: 100%;
		color: var(--ui-muted);
	}

	.mark {
		color: var(--ui-success);
	}

	/* Under the focus's ring, clear of it. */
	.said {
		margin: var(--ui-space-3) 0 0;
		color: var(--ui-muted);
		font: var(--ui-text-small);
	}

	.wrong .said {
		color: var(--ui-danger-words);
	}

	/* The one look of what can't be used. */
	.disabled {
		opacity: var(--ui-disabled);
	}

	.disabled .whole {
		cursor: default;
	}
</style>
