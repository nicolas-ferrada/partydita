<script lang="ts">
	// A host's control that cuts something short for everyone, asked first in place: its button
	// gives way to the question, with "Cancel", which takes the focus so that a press meant for
	// something else never acts, and the control's own button. Escape cancels too.
	import { Button } from '@partydita/game-kit';
	import { tick } from 'svelte';

	let {
		label,
		question,
		confirm,
		cancel,
		danger = false,
		disabled = false,
		onconfirm,
	}: {
		/** The control, as its button says it. */
		label: string;
		/** What pressing it does, asked. */
		question: string;
		/** The button that does it. */
		confirm: string;
		cancel: string;
		/** It can't be undone and ends something big, such as the game: in red. */
		danger?: boolean;
		disabled?: boolean;
		onconfirm: () => void;
	} = $props();

	const id = $props.id();
	let asking = $state(false);
	let area: HTMLElement | undefined;

	/** Opens or closes the question, and the focus goes to its first button. */
	const ask = async (open: boolean): Promise<void> => {
		const focused = area?.contains(area.ownerDocument.activeElement) ?? false;
		asking = open;
		await tick();
		if (open || focused) area?.querySelector('button')?.focus();
	};

	const onkey = (event: KeyboardEvent): void => {
		if (event.key !== 'Escape' || !asking) return;
		// Taken here, so that the screen doesn't go back too.
		event.preventDefault();
		void ask(false);
	};

	/** Holds its element, and takes Escape while the question shows. */
	const hold = (node: HTMLElement): (() => void) => {
		area = node;
		node.addEventListener('keydown', onkey);
		return () => {
			node.removeEventListener('keydown', onkey);
			area = undefined;
		};
	};
</script>

<div class="confirm" {@attach hold}>
	{#if asking}
		<p id="{id}-question">{question}</p>
		<div class="buttons">
			<Button quiet onclick={() => ask(false)}>{cancel}</Button>
			<Button
				{danger}
				{disabled}
				describedby="{id}-question"
				onclick={() => {
					void ask(false);
					onconfirm();
				}}
			>
				{confirm}
			</Button>
		</div>
	{:else}
		<Button quiet {disabled} onclick={() => ask(true)}>{label}</Button>
	{/if}
</div>

<style>
	.confirm {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 10px;
		text-align: center;
	}

	p {
		margin: 0;
	}

	.buttons {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 12px;
	}
</style>
