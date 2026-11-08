// What every screen shares: its look, the state it reads, and the gamepad and keys driving it.
export { default as Avatar } from './avatar/Avatar.svelte';
export { default as Button } from './Button.svelte';
export { default as FailureNote } from './FailureNote.svelte';
export {
	createGamepadNavigation,
	type GamepadNavigation,
	type GamepadNavigationOptions,
} from './gamepad/navigation';
export { createI18n, type I18n } from './i18n.svelte';
export { createKeyActions, type KeyActions, type KeyActionsOptions } from './keys';
export { default as LanguageSwitch } from './LanguageSwitch.svelte';
