<script lang="ts">
	// An event's page, from its address to what it's for: it asks what the event is, and speaks its
	// language from then on; then a guest gives a name and plays, or the host, whose link carried a
	// key, says what this screen is for and gets it. Where it can't, it says why and what to do.
	import { ApiError, type ApiClient, type OpenSocket } from '@partydita/core';
	import { eventInfo, hostEvent, returnToEvent, type EventInfo } from '@partydita/protocol';
	import { localeTag } from '@partydita/core';
	import { onMount } from 'svelte';
	import { guestLink, type EventMemory, type HostScreen } from './address';
	import { createEventConnection, type EventConnection } from './connection';
	import Guest from './Guest.svelte';
	import HostChoice from './HostChoice.svelte';
	import Join from './Join.svelte';
	import Message from './Message.svelte';
	import { browserLanguage, eventLanguage } from './texts';

	let {
		code,
		memory,
		api,
		open,
		onShown,
	}: {
		/** The event's code, or null where the address has none. */
		code: string | null;
		memory: EventMemory | null;
		api: ApiClient;
		open: OpenSocket;
		/** The page has something to show: the splash may go. */
		onShown: () => void;
	} = $props();

	type Asked = 'asking' | 'missing' | 'offline' | EventInfo;
	let asked = $state.raw<Asked>('asking');
	// Who this page is, which the tab and the phone remember.
	// svelte-ignore state_referenced_locally
	let host = $state(memory?.hostKey() != null);
	// svelte-ignore state_referenced_locally
	let screen = $state(memory?.screen() ?? null);
	let connection = $state.raw<EventConnection | null>(null);

	const language = $derived(
		typeof asked === 'string'
			? browserLanguage([...navigator.languages, navigator.language])
			: eventLanguage(asked.locale),
	);
	const t = $derived(language.t);

	$effect(() => {
		document.documentElement.lang = localeTag(language.locale);
		document.title = typeof asked === 'string' ? t('app') : `${asked.title} · ${t('app')}`;
	});

	async function ask(): Promise<void> {
		if (code === null) {
			asked = 'missing';
			onShown();
			return;
		}
		asked = 'asking';
		try {
			asked = await api.send(eventInfo(code));
			enter();
		} catch (error) {
			asked = error instanceof ApiError && error.status === 404 ? 'missing' : 'offline';
		}
		onShown();
	}

	/** Connects as who this page is, where it knows already: the host, or a guest who came before. */
	function enter(): void {
		if (code === null || memory === null) return;
		const key = host ? memory.hostKey() : null;
		const token = host ? null : memory.token();
		if (key !== null && screen === null) return;
		if (key === null && token === null) return;
		connection = createEventConnection({
			code,
			ticket: async () =>
				key !== null
					? (await api.send(hostEvent(code, key))).ticket
					: (await api.send(returnToEvent(code), token ?? '')).ticket,
			open,
			timers: window,
			random: Math.random,
			clock: Date.now,
		});
	}

	function leave(): void {
		connection?.close();
		connection = null;
	}

	function show(next: HostScreen | null): void {
		leave();
		memory?.setScreen(next);
		screen = next;
		enter();
	}

	function asGuest(): void {
		leave();
		memory?.leaveHost();
		host = false;
		screen = null;
		enter();
	}

	/** The guest's token isn't taken any more: they give a name again. */
	function forget(): void {
		leave();
		memory?.setToken(null);
	}

	onMount(() => {
		void ask();
		// A phone that slept, or a network that came back: the socket may be gone and not know.
		const check = (): void => {
			if (document.visibilityState === 'visible') connection?.check();
		};
		document.addEventListener('visibilitychange', check);
		window.addEventListener('online', check);
		return () => {
			document.removeEventListener('visibilitychange', check);
			window.removeEventListener('online', check);
			leave();
		};
	});
</script>

{#if asked === 'asking'}
	<Message title={t('loading')} />
{:else if asked === 'missing'}
	<Message title={t('notFound')} how={t('notFoundHow')} mood="ko" />
{:else if asked === 'offline'}
	<Message
		title={t('offline')}
		mood="effort"
		action={{ label: t('tryAgain'), run: () => void ask() }}
	/>
{:else if code !== null && memory !== null}
	{#if host && screen === null}
		<HostChoice {t} title={asked.title} onChoose={show} onGuest={asGuest} />
	{:else if connection === null}
		<Join
			{t}
			locale={language.locale}
			title={asked.title}
			{code}
			{api}
			onJoined={(token) => {
				memory.setToken(token);
				enter();
			}}
		/>
	{:else if host}
		<!-- Fetched only by the host, so that a guest's phone never carries them. -->
		{#await screen === 'big' ? import('./BigScreen.svelte') : import('./Control.svelte')}
			<Message title={t('loading')} />
		{:then { default: Host }}
			<Host
				{t}
				{connection}
				link={guestLink(window.location.origin, code)}
				onChange={() => show(null)}
			/>
		{:catch}
			<Message
				title={t('offline')}
				mood="effort"
				action={{ label: t('reload'), run: () => window.location.reload() }}
			/>
		{/await}
	{:else}
		<Guest {t} {connection} onRefused={forget} />
	{/if}
{/if}
