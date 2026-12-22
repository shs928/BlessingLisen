// @vitest-environment jsdom

import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { TooltipProvider } from '~/components/ui/tooltip'
import { m } from '~/paraglide/messages.js'
import { GeneralSection } from './general'
import type { SettingsViewModel } from './shared'

vi.mock('@tauri-apps/plugin-autostart', () => ({ isEnabled: vi.fn(async () => false), enable: vi.fn(), disable: vi.fn() }))
vi.mock('@tauri-apps/plugin-opener', () => ({ openUrl: vi.fn() }))
vi.mock('sonner', () => ({ toast: { error: vi.fn() } }))

const vm = {
	preference: { displayLanguage: 'zh-CN', theme: 'light', closeToTray: false, preventSleep: false },
	reportIssue: vi.fn(),
} as unknown as SettingsViewModel

afterEach(() => cleanup())

function mount() {
	render(
		<TooltipProvider>
			<GeneralSection vm={vm} />
		</TooltipProvider>,
	)
}

describe('general settings', () => {
	it('omits automatic update, beta update, sponsor, and discord entries', () => {
		mount()
		expect(screen.queryByText(m.autoUpdate())).toBeNull()
		expect(screen.queryByText(m.betaUpdates())).toBeNull()
		expect(screen.queryByText(m.supportTheProject())).toBeNull()
		expect(screen.queryByText(m.discordCommunity())).toBeNull()
		expect(screen.getByText(m.projectLink())).toBeTruthy()
		expect(screen.getByText(m.reportIssue())).toBeTruthy()
	})
})
