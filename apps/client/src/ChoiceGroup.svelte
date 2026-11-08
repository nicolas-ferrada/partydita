<script lang="ts" generics="Value extends string | number | boolean">
	// A labeled row of choices, each a finger-sized pill, with the one the room holds pressed. A press
	// asks for its choice, the pressed one's too, since a pick still on its way may change what the
	// room holds. The room decides: the pressed one moves only once the room says so.
	// Buttons rather than a list box, since a gamepad's d-pad reaches each one, and the choices wrap
	// onto as many lines as they need.

	let {
		label,
		choices,
		current,
		name,
		detail,
		lang,
		onpick,
	}: {
		label: string;
		choices: readonly Value[];
		/** The value the room holds, if any. */
		current: Value | undefined;
		/** A choice as the player reads it. */
		name: (value: Value) => string;
		/** A line under a choice's name that says more about it. */
		detail?: ((value: Value) => string) | undefined;
		/** The language a choice's name is in, where it isn't the page's. */
		lang?: ((value: Value) => string) | undefined;
		/** Asks for a choice: whoever asks leaves out one the room holds with nothing on its way. */
		onpick: (value: Value) => void;
	} = $props();

	const id = $props.id();
</script>

<div class="group" role="group" aria-labelledby="{id}-label">
	<span class="label" id="{id}-label">{label}</span>
	<div class="choices">
		{#each choices as choice (choice)}
			<button
				type="button"
				aria-pressed={choice === current}
				lang={lang?.(choice)}
				onclick={() => onpick(choice)}
			>
				<span class="name">{name(choice)}</span>
				{#if detail}
					<span class="detail">{detail(choice)}</span>
				{/if}
			</button>
		{/each}
	</div>
</div>

<style>
	.group {
		display: flex;
		flex-direction: column;
		gap: 6px;
		text-align: start;
	}

	.label {
		font-size: 0.875rem;
		font-weight: 600;
		opacity: 0.85;
	}

	.choices {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
	}

	button {
		display: flex;
		flex-direction: column;
		justify-content: center;
		/* A finger-sized target. */
		min-width: 44px;
		min-height: 44px;
		padding: 4px 14px;
		border: 2px solid rgb(255 255 255 / 35%);
		border-radius: 22px;
		background: transparent;
		color: inherit;
		font: inherit;
		line-height: 1.2;
		text-align: center;
		cursor: pointer;
		/* No double-tap zoom, so a tap picks at once. */
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	button[aria-pressed='true'] {
		border-color: #5b3cc4;
		background: #5b3cc4;
		color: #fff;
		font-weight: 600;
	}

	@media (hover: hover) {
		button[aria-pressed='false']:hover {
			background: rgb(255 255 255 / 15%);
		}
	}

	button:active {
		transform: scale(0.97);
	}

	button:focus {
		outline: 3px solid #0b62d6;
		outline-offset: 2px;
	}

	/* A click or a tap shows no ring, and the keyboard and a gamepad do, as on every button. */
	:global(html:not([data-gamepad])) button:focus:not(:focus-visible) {
		outline: none;
	}

	.detail {
		font-size: 0.75rem;
		font-weight: 400;
		opacity: 0.85;
	}
</style>
