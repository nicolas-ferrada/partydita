<script lang="ts">
	// A number that counts to its new value as it changes, as the production client's points do. It
	// shows its first value as it is, and with less motion every value at once.
	import { untrack } from 'svelte';
	import { COUNT_MS, countAt, lessMotion } from './motion';

	let {
		value,
		format,
	}: {
		value: number;
		/** The number as words, as "12 points". */
		format: (value: number) => string;
	} = $props();

	let shown = $state(untrack(() => value));

	$effect(() => {
		const to = value;
		const from = untrack(() => shown);
		if (from === to) return;
		if (lessMotion()) {
			shown = to;
			return;
		}
		let frame = requestAnimationFrame(function count(start) {
			const step = (now: number): void => {
				shown = countAt(from, to, now - start);
				if (now - start < COUNT_MS) frame = requestAnimationFrame(step);
			};
			step(start);
		});
		return () => cancelAnimationFrame(frame);
	});
</script>

{format(shown)}
