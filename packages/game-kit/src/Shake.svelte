<script lang="ts">
	// A shake from side to side, as the production client's for a miss or a refusal: what it holds
	// swings three times each way, dying down, as it shows with a `trigger` and again each time the
	// trigger changes. Nothing while the trigger is null, and never with less motion. It moves without
	// being drawn again, so what it holds keeps its focus and works throughout.
	import type { Snippet } from 'svelte';
	import { lessMotion, SHAKE_MS, shakeFrames } from './motion';

	let {
		trigger,
		children,
	}: {
		/** Each new value shakes once; null shakes nothing. */
		trigger: unknown;
		children: Snippet;
	} = $props();

	// Runs again as the trigger changes, the shake before it stopped first.
	const shake = (node: HTMLElement): (() => void) | undefined => {
		if (trigger === null || trigger === undefined || lessMotion()) return undefined;
		const motion = node.animate(shakeFrames(), { duration: SHAKE_MS });
		return () => motion.cancel();
	};
</script>

<div class="shake" {@attach shake}>{@render children()}</div>
