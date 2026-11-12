// The components that still write a color as it is, rather than reading the theme's custom
// properties: today's, before the theme. Each ticket that moves a component to the theme takes it off
// the list, and nothing joins it: the raw-color test fails on a color written outside it, and on a
// file here that no longer writes one.
export const RAW_COLOR_FILES: readonly string[] = [
	'apps/client/src/AudienceCard.svelte',
	'apps/client/src/AudienceList.svelte',
	'apps/client/src/AvatarPicker.svelte',
	'apps/client/src/CharacterFlat.svelte',
	'apps/client/src/CharacterPicker.svelte',
	'apps/client/src/CharacterPreview.svelte',
	'apps/client/src/CommunityCard.svelte',
	'apps/client/src/CommunityLink.svelte',
	'apps/client/src/JoinRoom.svelte',
	'apps/client/src/LeaveAccount.svelte',
	'apps/client/src/LinkedAccounts.svelte',
	'apps/client/src/MaintenanceScreen.svelte',
	'apps/client/src/NicknameForm.svelte',
	'apps/client/src/PlatformFailed.svelte',
	'apps/client/src/Plaza2D.svelte',
	'apps/client/src/ProviderButton.svelte',
	'apps/client/src/RoomPanel.svelte',
	'apps/client/src/RoomQr.svelte',
	'apps/client/src/gameHost/GameScreen.svelte',
	'apps/client/src/gameHost/MomentLayer.svelte',
	'apps/client/src/profile/AchievementGrid.svelte',
	'apps/client/src/profile/AchievementList.svelte',
	'apps/client/src/profile/AchievementTile.svelte',
	'apps/client/src/profile/AfterGameCard.svelte',
	'apps/client/src/profile/GuestNotice.svelte',
	'apps/client/src/profile/ProfileView.svelte',
	'apps/client/src/profile/XpBar.svelte',
	'apps/client/src/readout/Readout.svelte',
];
