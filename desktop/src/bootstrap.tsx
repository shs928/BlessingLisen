import ReactDOM from 'react-dom/client'
import { getCurrentWindow } from '@tauri-apps/api/window'
import { unregisterAll } from '@tauri-apps/plugin-global-shortcut'
import './globals.css'
import { CONFIG_KEYS } from './lib/config-keys'
import * as configStore from './lib/config-store'
import { supportedLanguages } from './lib/i18n'
import { runMigrations } from './lib/migrations'
import { getLocale, setLocale } from './paraglide/runtime.js'
import Root from './root'

const DEFAULT_LOCALE = 'zh-CN'

function applyInitialLocale() {
	try {
		const saved = typeof configStore.readConfig === 'function' ? configStore.readConfig<string>(CONFIG_KEYS.displayLanguage, DEFAULT_LOCALE) : DEFAULT_LOCALE
		const target = supportedLanguages[saved] ? saved : DEFAULT_LOCALE
		if (target !== getLocale()) setLocale(target as never, { reload: false })
		document.documentElement.lang = target
	} catch {
		/* keep default locale in test environments */
	}
}

/**
 * Settings are read synchronously during render, so the config file has to be in memory before the
 * first paint — otherwise the window opens with the default theme and language and then corrects
 * itself. Migrations run after the load because they write through the same store.
 */
async function start() {
	await configStore.loadConfigStore()
	runMigrations()
	applyInitialLocale()
	// Native registrations outlive a webview reload, including their dead JS callbacks.
	// Clear them before either shortcut provider mounts. Auxiliary windows must never
	// clear the main window's live shortcuts when their own webviews start.
	if (getCurrentWindow().label === 'main') {
		try {
			await unregisterAll()
		} catch (error) {
			console.error('Failed to clear shortcuts from the previous webview:', error)
		}
	}
	ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(<Root />)
}

void start()
