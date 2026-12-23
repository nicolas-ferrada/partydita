// What every screen shares: its look, the theme its root carries (`./theme` alone, for a module that
// needs only its values), the controls it's drawn from and the chrome's icons, the sheets, dialogs
// and notices over it and a tip's bubble, the room the sheets stand in, the state it reads, the
// gamepad and keys driving it and the mark of the one in use, a cover keeping what's behind it out
// of their reach, how a layer over it takes the focus and gives it back, a part that scrolls within
// their reach, how tall a part is, a finger's swipe down that closes a sheet, and the zoom an element
// is drawn at and whether the browser draws zoom as the standard says (`./zoom` alone, for a module
// that needs only them), a place that waits for what's coming, in its shape, and how what it waited
// for fades in.
// And what an avatar draws, for a picture drawn on a canvas to draw it the same.
export { applyScale, applyTheme } from './applyTheme';
export { default as Avatar } from './avatar/Avatar.svelte';
export { PRESET_ICONS } from './avatar/icons';
export { provideLevels, type Levels } from './avatar/levels';
export { avatarLook, type AvatarLook } from './avatar/look';
export { default as MemberFace } from './avatar/MemberFace.svelte';
export { providePortraits, type Portraits } from './avatar/portraits';
export { borderHeight } from './borderHeight';
export { default as Button } from './Button.svelte';
export { default as Card } from './Card.svelte';
export { default as Chip } from './Chip.svelte';
export { default as ChunkFailureNote } from './ChunkFailureNote.svelte';
export { default as ChoiceRows } from './ChoiceRows.svelte';
export { default as Dialog } from './Dialog.svelte';
export { fadeIn } from './fadeIn';
export { default as FailureNote } from './FailureNote.svelte';
export { default as Field } from './Field.svelte';
export {
	createGamepadNavigation,
	PAD_PRESS,
	PAD_RELEASE,
	type GamepadNavigation,
	type GamepadNavigationOptions,
	type PadButton,
} from './gamepad/navigation';
export {
	createI18n,
	type I18n,
	type I18nOptions,
	type StartedI18n,
	type WithLaterTexts,
} from './i18n.svelte';
export { default as Icon } from './Icon.svelte';
export { default as IconButton } from './IconButton.svelte';
export { ICONS, type IconName } from './icons';
export { inertWhile } from './inert';
export { markKeyboard } from './keyboardMark';
export { createKeyActions, type KeyActions, type KeyActionsOptions } from './keys';
export { focusedNow, holdFocus } from './layer';
export { default as LanguageFailure } from './LanguageFailure.svelte';
export { default as LanguageSwitch } from './LanguageSwitch.svelte';
export { default as LevelChip } from './LevelChip.svelte';
export { default as LiveChip } from './LiveChip.svelte';
export { default as Notice } from './Notice.svelte';
export { default as Row } from './Row.svelte';
export { default as Rows } from './Rows.svelte';
export { reachWhileScrolling } from './scrollReach';
export { default as Segmented } from './Segmented.svelte';
export { default as Sheet } from './Sheet.svelte';
export { default as Skeleton } from './Skeleton.svelte';
export { default as SkeletonRows } from './SkeletonRows.svelte';
export {
	createSheetRoom,
	provideSheetRoom,
	sheetRoomHere,
	type SheetBox,
	type SheetRoom,
	type SheetStand,
} from './sheetRoom.svelte';
export { swipeDown, type SwipeDownOptions } from './swipeDown';
export { default as Switch } from './Switch.svelte';
export { default as TeamChip } from './TeamChip.svelte';
export { default as TipBubble } from './TipBubble.svelte';
export { default as Wait } from './Wait.svelte';
export { themeProperties, type ByLayout, type Layout } from './theme';
export { drawsZoom, zoomOf } from './zoom';
