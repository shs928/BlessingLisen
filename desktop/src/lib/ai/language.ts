import { getLocale } from '~/paraglide/runtime.js'

/** The app language as a word the model understands: "Simplified Chinese", "English", "Français". */
export function appLanguageName() {
	const locale = getLocale()
	if (locale === 'zh-CN') return 'Simplified Chinese'
	if (locale === 'zh-HK') return 'Traditional Chinese'
	try {
		return new Intl.DisplayNames(['en'], { type: 'language' }).of(locale) ?? 'Simplified Chinese'
	} catch {
		return 'Simplified Chinese'
	}
}
