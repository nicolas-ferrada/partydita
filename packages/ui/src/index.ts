// What every screen shares: its look, the state it reads, and the gamepad driving its controls.
export {
	createGamepadNavigation,
	type GamepadNavigation,
	type GamepadNavigationOptions,
} from './gamepad/navigation';
export { createI18n, type I18n } from './i18n.svelte';
export { default as LanguageSwitch } from './LanguageSwitch.svelte';
