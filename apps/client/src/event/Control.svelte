<script lang="ts">
	// The host's control, on their phone: one big button that moves the event on, whatever comes next,
	// what's on the big screen meanwhile, whether each answer waits for them, who is there, and the
	// guests' link. It never says the right answer before everyone sees it: the host may be playing too.
	import { serverNow } from '@partydita/game-kit/serverNow';
	import { Button, Dialog, Switch } from '@partydita/ui';
	import CharacterFlat from '../CharacterFlat.svelte';
	import { readable } from './address';
	import Backdrop from './Backdrop.svelte';
	import type { EventConnection } from './connection';
	import Exit, { isExit } from './Exit.svelte';
	import { createHosting, nextLabel } from './hosting.svelte';
	import { characterOf } from './look';
	import Message from './Message.svelte';
	import OptionTile from './OptionTile.svelte';
	import QrCode from './QrCode.svelte';
	import Ranking from './Ranking.svelte';
	import type { EventTranslate } from './texts';
	import TimeLeft from './TimeLeft.svelte';

	let {
		t,
		connection,
		link,
		onChange,
	}: {
		t: EventTranslate;
		connection: EventConnection;
		/** The guests' link. */
		link: string;
		/** Changes what this screen is for. */
		onChange: () => void;
	} = $props();

	// svelte-ignore state_referenced_locally
	const hosting = createHosting(connection);
	const time = serverNow({ now: () => connection.now() });
	const view = $derived($connection.view);
	// By name, to find the one to take out.
	const people = $derived([...$connection.people].sort((a, b) => a.name.localeCompare(b.name)));
	const now = $derived(view?.phase === 'question' ? time.now : null);
	const label = $derived(view === null ? null : nextLabel(view));

	/** What asks before it happens: taking a guest out, or playing it all again. */
	let asking = $state.raw<{ readonly id: string; readonly name: string } | 'again' | null>(null);
	let copied = $state(false);

	function sure(): void {
		if (asking === 'again') hosting.again();
		else if (asking !== null) hosting.remove(asking.id);
		asking = null;
	}

	async function copy(): Promise<void> {
		try {
			await navigator.clipboard.writeText(link);
			copied = true;
			setTimeout(() => (copied = false), 2_000);
		} catch {
			// Refused: the link is there to be read, and its QR code to be scanned.
		}
	}
</script>

<svelte:window
	onkeydown={(event) => {
		if (event.key === 'Escape') asking = null;
	}}
/>

{#if isExit($connection.status)}
	<Exit {t} exit={$connection.status} onBack={() => connection.reopen()} />
{:else if view === null}
	<Message title={t('loading')} />
{:else}
	<Backdrop />
	<main>
		<p class="event">{view.title}</p>

		<section class="now">
			{#if view.phase === 'lobby'}
				<h1>
					{people.length === 0
						? t('waiting')
						: people.length === 1
							? t('hereOne', { count: people.length })
							: t('here', { count: people.length })}
				</h1>
			{:else if view.phase === 'over'}
				<h1>{t('over')}</h1>
				<Ranking {t} top={view.top.slice(0, 3)} />
			{:else if view.question !== null}
				<div class="at">
					<div>
						<p class="quiet">{t('question', { n: view.index + 1, total: view.total })}</p>
						{#if view.phase === 'question'}
							<p class="answered">
								{t('answered', { count: $connection.answered, people: people.length })}
							</p>
						{/if}
					</div>
					{#if view.phase === 'question'}<TimeLeft {t} {view} {now} />{/if}
				</div>
				<h1 class="question">{view.question.text}</h1>
				{#if view.reveal !== null}
					<div class="right">
						<OptionTile
							{t}
							place={view.reveal.correct}
							text={view.question.options[view.reveal.correct] ?? ''}
							look="right"
							count={view.reveal.counts[view.reveal.correct] ?? 0}
						/>
					</div>
				{/if}
			{/if}
			{#if label !== null}
				<Button
					wide
					busy={hosting.moving}
					disabled={view.phase === 'lobby' && people.length === 0}
					onclick={() => hosting.next(view)}>{t(label)}</Button
				>
			{:else}
				<Button wide variant="secondary" onclick={() => (asking = 'again')}>{t('again')}</Button>
			{/if}
			<p class="note" role="status">
				{#if $connection.status === 'reconnecting'}
					{t('reconnecting')}
				{:else if hosting.note}
					{t(hosting.note)}
				{/if}
			</p>
		</section>

		{#if view.phase !== 'over'}
			<section class="hold">
				<div>
					<h2 id="hold">{t('hold')}</h2>
					<p id="hold-how" class="quiet">{t('holdHow', { next: t('next') })}</p>
				</div>
				<Switch
					on={view.hold}
					busy={hosting.holding}
					labelledby="hold"
					describedby="hold-how"
					onchange={(on) => hosting.hold(on)}
				/>
			</section>
		{/if}

		<section>
			<h2>{t('link')}</h2>
			<div class="link">
				<div class="qr"><QrCode {link} label={t('qr', { link })} /></div>
				<div class="words">
					<p>{readable(link)}</p>
					<Button small variant="secondary" onclick={() => void copy()}>
						{copied ? t('copied') : t('copy')}
					</Button>
				</div>
			</div>
		</section>

		{#if people.length > 0}
			<section>
				<h2>{t('people')} · {people.length}</h2>
				<ul>
					{#each people as { id, name } (id)}
						<li>
							<span class="face"><CharacterFlat character={characterOf(id)} /></span>
							<span class="name">{name}</span>
							<button
								type="button"
								aria-label={t('removeName', { name })}
								onclick={() => (asking = { id, name })}>{t('remove')}</button
							>
						</li>
					{/each}
				</ul>
			</section>
		{/if}

		<Button variant="link" onclick={onChange}>{t('change')}</Button>
	</main>

	{#if asking !== null}
		<Dialog
			title={asking === 'again' ? t('again') : t('removeName', { name: asking.name })}
			describedby="sure"
			close={t('cancel')}
			asks
			onClose={() => (asking = null)}
		>
			<p id="sure">
				{asking === 'again' ? t('againSure') : t('removeSure', { name: asking.name })}
			</p>
			{#snippet actions()}
				<Button variant="secondary" onclick={() => (asking = null)}>{t('cancel')}</Button>
				<Button variant={asking === 'again' ? 'primary' : 'danger'} onclick={sure}>
					{asking === 'again' ? t('againYes') : t('remove')}
				</Button>
			{/snippet}
		</Dialog>
	{/if}
{/if}

<style>
	main {
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--ui-space-4);
		max-width: 520px;
		min-height: calc(100vh / var(--ui-scale));
		margin: 0 auto;
		padding: calc(72px + env(safe-area-inset-top)) var(--ui-space-4)
			calc(var(--ui-space-6) + env(safe-area-inset-bottom));
	}

	.event {
		font: var(--ui-text-title);
		font-kerning: none;
		text-shadow: 0 0.08em 0 rgb(var(--ui-prop-ink-rgb) / 75%);
		text-wrap: balance;
		overflow-wrap: anywhere;
		text-align: center;
	}

	section {
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-3);
		width: 100%;
		padding: var(--ui-space-5);
		border-radius: 24px;
		background: var(--ui-sheet);
		box-shadow: 0 5px 0 rgb(var(--ui-prop-ink-rgb) / 45%);
	}

	.at {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--ui-space-3);
	}

	.answered {
		font: var(--ui-text-subheading);
		font-variant-numeric: tabular-nums;
	}

	h1 {
		font: var(--ui-text-heading);
		overflow-wrap: anywhere;
	}

	h2 {
		font: var(--ui-text-subheading);
	}

	/* Room for its ring. */
	.right {
		margin: var(--ui-space-2) 0;
	}

	.quiet {
		color: var(--ui-muted);
		font: var(--ui-text-small);
	}

	.note:empty {
		display: none;
	}

	.note {
		text-align: center;
	}

	.hold {
		flex-direction: row;
		align-items: center;
		justify-content: space-between;
	}

	.link {
		display: flex;
		align-items: center;
		gap: var(--ui-space-4);
	}

	.qr {
		flex: none;
		width: 112px;
	}

	.words {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--ui-space-2);
		min-width: 0;
		overflow-wrap: anywhere;
	}

	li {
		display: flex;
		align-items: center;
		gap: var(--ui-space-3);
		min-height: 48px;
	}

	.face {
		flex: none;
		width: 28px;
		height: 32px;
	}

	.name {
		flex: 1;
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	li button {
		flex: none;
		min-height: var(--ui-size-touch);
		padding: 0 var(--ui-space-3);
		border: 0;
		border-radius: var(--ui-radius-button-small);
		background: none;
		color: var(--ui-danger-words);
		font: var(--ui-text-button-small);
		cursor: pointer;
	}

	li button:focus-visible,
	:global(html[data-gamepad]) li button:focus {
		outline: var(--ui-size-ring) solid var(--ui-ring);
		outline-offset: 0;
	}
</style>
