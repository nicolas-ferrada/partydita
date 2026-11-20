<script lang="ts">
	// A place that waits, with a mark for its shape and one for what came, for its test to draw.
	import Wait from './Wait.svelte';

	let {
		value,
		waiting = true,
		shown = false,
		label,
	}: {
		value?: string | undefined;
		waiting?: boolean;
		shown?: boolean;
		label?: string | undefined;
	} = $props();
</script>

<Wait {value} {waiting} {shown} {label}>
	{#snippet shape()}
		<span class="shape-mark"></span>
	{/snippet}
	{#snippet children(came)}
		<span class="came-mark">{came}</span>
	{/snippet}
</Wait>
