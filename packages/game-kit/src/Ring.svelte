<script lang="ts">
	// The one look of what's picked among choices, and of how an answer stands: a ring out of the
	// edge of what holds it, as wide as the focus ring and as far out, over the screen rather than the
	// control's own fill, so that a fill never hides it. In the theme's selected for the player's pick,
	// success for the right answer and danger for a wrong one. It follows the rounded corners of what
	// holds it, which places it, and takes no press.
	let {
		tone = 'selected',
		radius,
	}: {
		tone?: 'selected' | 'success' | 'danger';
		/** The corners' radius of what it rings, as CSS writes it. */
		radius: string;
	} = $props();
</script>

<span class={['ring', tone]} style:--radius={radius} aria-hidden="true"></span>

<style>
	.ring {
		--out: calc(var(--ui-size-ring-offset) + var(--ui-size-ring));
		position: absolute;
		inset: calc(-1 * var(--out));
		border: var(--ui-size-ring) solid var(--tone);
		border-radius: calc(var(--radius) + var(--out));
		pointer-events: none;
	}

	.selected {
		--tone: var(--ui-selected);
	}

	.success {
		--tone: var(--ui-success);
	}

	.danger {
		--tone: var(--ui-danger);
	}
</style>
