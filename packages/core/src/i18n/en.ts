// The English texts. Their keys are every key the app has, and a {name} in a text is a parameter.
export const en = {
	'app.name': 'Partydita',

	'home.runningIn': 'Running in {platform}',
	'home.runningInOn': 'Running in {platform} ({device})',

	'platform.web': 'the browser',
	'platform.discord': 'Discord',
	'device.desktop': 'desktop',
	'device.mobile': 'mobile',

	'status.loading': 'Connecting to {platform}…',
	'status.ready': 'Connected to {platform}',
	'status.error': 'Couldn’t connect to {platform}',

	// Where a call to the server failed, by why, and the button that tries it again.
	'failure.unexpected': 'Something went wrong.',
	'failure.offline': 'Couldn’t connect. Check your connection.',
	'failure.wait': 'Too many tries for now. Wait a moment, then try again.',
	'failure.retry': 'Try again',
	// The screen while the server is in maintenance.
	'maintenance.title': 'We’re doing maintenance',
	'maintenance.body': 'Partydita will be back soon. Try again in a little while.',
	'maintenance.trying': 'Trying…',

	'plaza.loading': 'Loading the plaza…',
	// The 2D plaza, where the 3D one can't draw.
	'plaza.unavailable': 'The 3D plaza isn’t available on this device.',
	'plaza.pickTable': 'Pick a table to play',
	// Why the 3D plaza doesn't show, where the player can bring it back.
	'plaza.off': 'The 3D plaza is turned off.',
	'plaza.tooSlow': 'The 3D plaza was too slow on this device, so it’s hidden.',
	'plaza.show': 'Show the 3D plaza',

	// The graphics setting, and its choices.
	'graphics.title': 'Graphics',
	'graphics.auto': 'Automatic',
	'graphics.high': 'High',
	'graphics.medium': 'Medium',
	'graphics.low': 'Low',
	'graphics.off': 'Off: the 2D plaza',
	'graphics.close': 'Close',

	// The plaza's tables, each named after its game.
	'table.impostor': 'Impostor',
	'table.tutti': 'Tutti Frutti',
	'table.trivia': 'Trivia',
	'table.twentyOne': 'Twenty-one',
	'table.sit': 'Sit at the {table} table',
	'table.placeholder': 'The game will appear here.',
	'table.back': 'Back to the plaza',
	'table.hidePlaza': 'Hide plaza',
	'table.showPlaza': 'Show plaza',

	// The test build's readout of how the plaza draws.
	'readout.fps': '{fps} fps',
	'readout.frames': '{frames} frames drawn',
	'readout.refresh': '{hz} Hz screen',
	// The quality tier, by its name in the graphics setting, and the pixel ratio.
	'readout.quality': '{tier}, {ratio}×',

	// Whose avatar it is, for screen readers and for a photo that can't show.
	'avatar.label': '{name}’s avatar',

	'language.label': 'Language',
	// Each language names itself, so a player finds theirs whatever the current one is.
	'language.name': 'English',

	'help.hardwareAcceleration.web':
		'Turn on hardware acceleration in your browser’s settings (it may be called “Use graphics acceleration when available”), then restart the browser.',
	'help.hardwareAcceleration.discord':
		'In Discord, open User Settings, go to Advanced and turn on Hardware Acceleration. Discord restarts to apply it.',

	// The notice where the device draws the plaza without its graphics card, over the platform's
	// help on hardware acceleration.
	'softwareNotice.title': 'The plaza may run slowly without hardware acceleration',
	'softwareNotice.dismiss': 'Got it',

	// The notice that a new version of the app is out, and its button, as the platform offers it.
	'newVersion.title': 'A new version is ready',
	'newVersion.reload': 'Reload',
	'newVersion.closeActivity': 'Close the activity',
	// What Discord is told as the Activity closes for the new version.
	'newVersion.openAgain': 'A new version of Partydita is ready. Open the activity again to play.',

	// The commit the build was made from, so that a tester can name what they ran.
	'build.label': 'Build {commit}',
} as const satisfies Record<string, string>;
