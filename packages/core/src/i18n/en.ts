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

	'plaza.loading': 'Loading the plaza…',
	'plaza.failed': 'The plaza couldn’t start on this device.',
	// The 2D plaza, where the 3D one can't draw.
	'plaza.unavailable': 'The 3D plaza isn’t available on this device.',
	'plaza.pickTable': 'Pick a table to play',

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

	'language.label': 'Language',
	// Each language names itself, so a player finds theirs whatever the current one is.
	'language.name': 'English',

	'help.hardwareAcceleration.web':
		'Turn on hardware acceleration in your browser’s settings (it may be called “Use graphics acceleration when available”), then restart the browser.',
	'help.hardwareAcceleration.discord':
		'In Discord, open User Settings, go to Advanced and turn on Hardware Acceleration. Discord restarts to apply it.',

	// The commit the build was made from, so that a tester can name what they ran.
	'build.label': 'Build {commit}',
} as const satisfies Record<string, string>;
