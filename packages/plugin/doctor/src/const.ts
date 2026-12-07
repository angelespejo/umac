import {
	description,
	name,
	version,
} from '../package.json'

export {
	description,
	version,
	name,
}

export const BIN_NAME = 'umac-doctor'
export const HELP_URL = 'https://github.com/angelespejo/umac'

export const PERMISSION_PANES = {
	automation      : 'x-apple.systempreferences:com.apple.preference.security?Privacy_Automation',
	accessibility   : 'x-apple.systempreferences:com.apple.preference.security?Privacy_Accessibility',
	screenRecording : 'x-apple.systempreferences:com.apple.preference.security?Privacy_ScreenCapture',
	fullDiskAccess  : 'x-apple.systempreferences:com.apple.preference.security?Privacy_AllFiles',
} as const

export const CHECK_GROUP = {
	ENVIRONMENT : 'environment',
	PERMISSIONS : 'permissions',
	SECURITY    : 'security',
	UMAC        : 'umac',
} as const

export type CheckGroup = typeof CHECK_GROUP[keyof typeof CHECK_GROUP]

export const CHECK_GROUP_LABEL: Record<CheckGroup, string> = {
	environment : 'Environment',
	permissions : 'Permissions',
	security    : 'Security',
	umac        : 'umac',
}
