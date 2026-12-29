<script module lang="ts">
	import type { EventStatus } from './connection';

	/** The ways a stay at the event ends, each with its words and what may be done. */
	const EXITS = {
		full: { title: 'full', how: 'fullHow', action: 'tryAgain' },
		removed: { title: 'removed', how: 'removedHow', action: null },
		gone: { title: 'gone', how: 'goneHow', action: null },
		replaced: { title: 'replaced', how: 'replacedHow', action: 'playHere' },
		refused: { title: 'refused', how: 'refusedHow', action: null },
	} as const;

	export type Exit = keyof typeof EXITS;

	/** Whether the connection is over, for one of these. */
	export const isExit = (status: EventStatus): status is Exit =>
		Object.prototype.hasOwnProperty.call(EXITS, status);
</script>

<script lang="ts">
	// Why the page isn't at the event any more, and the way back where there's one.
	import Message from './Message.svelte';
	import type { EventTranslate } from './texts';

	let {
		t,
		exit,
		onBack,
	}: {
		t: EventTranslate;
		exit: Exit;
		onBack: () => void;
	} = $props();

	const { title, how, action } = $derived(EXITS[exit]);
</script>

{#if action === null}
	<Message title={t(title)} how={t(how)} />
{:else}
	<Message title={t(title)} how={t(how)} action={{ label: t(action), run: onBack }} />
{/if}
