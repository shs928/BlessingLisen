import { openUrl } from '@tauri-apps/plugin-opener'
import { Play } from 'lucide-react'
import { useMemo, type MouseEvent } from 'react'
import Markdown, { type Components } from 'react-markdown'

const TIMESTAMP_HREF_PREFIX = '#vibe-ts-'

/** Only web links leave the app, and only through the system browser. */
export function webLinkTarget(href: string | undefined): string | null {
	if (!href) return null
	try {
		const url = new URL(href)
		return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : null
	} catch {
		return null
	}
}

/** Parses `MM:SS` or `HH:MM:SS` into total seconds, or null if malformed. */
export function parseTimestampSeconds(label: string): number | null {
	const parts = label.trim().split(':').map(Number)
	if (parts.some((n) => !Number.isInteger(n) || n < 0)) return null
	if (parts.length === 2) {
		const [minutes, seconds] = parts
		if (seconds >= 60) return null
		return minutes * 60 + seconds
	}
	if (parts.length === 3) {
		const [hours, minutes, seconds] = parts
		if (minutes >= 60 || seconds >= 60) return null
		return hours * 3600 + minutes * 60 + seconds
	}
	return null
}

/**
 * Turns standalone `[MM:SS]` or `[HH:MM:SS]` citations into clickable internal `#vibe-ts-<seconds>` links,
 * skipping fenced code blocks, inline code spans, and existing markdown links `[label](url)`.
 */
export function linkifyTimestamps(markdown: string): string {
	const segments = markdown.split(/(```[\s\S]*?```|`[^`\n]+`)/g)
	return segments
		.map((part, index) => {
			// Odd indices are fenced or inline code blocks: leave them verbatim.
			if (index % 2 === 1) return part
			return part.replace(/\[(\d{1,2}:\d{2}(?::\d{2})?)\](?!\()/g, (match, time: string) => {
				const seconds = parseTimestampSeconds(time)
				return seconds === null ? match : `[${time}](${TIMESTAMP_HREF_PREFIX}${seconds})`
			})
		})
		.join('')
}

function stopNavigation(event: MouseEvent<HTMLAnchorElement>) {
	event.preventDefault()
	event.stopPropagation()
}

function createComponents(onSeekTimestamp?: (seconds: number) => void): Components {
	// Summaries are model output and transcripts can carry anything the model heard, so the
	// rendered Markdown is untrusted. Images are dropped; links open http(s) targets in the
	// system browser and never navigate the webview.
	return {
		img: () => null,
		a: ({ href, children, title }) => {
			if (onSeekTimestamp && href?.startsWith(TIMESTAMP_HREF_PREFIX)) {
				const seconds = Number(href.slice(TIMESTAMP_HREF_PREFIX.length))
				if (Number.isFinite(seconds) && seconds >= 0) {
					return (
						<button
							type="button"
							onClick={() => onSeekTimestamp(seconds)}
							className="not-prose mx-0.5 inline-flex cursor-pointer items-center gap-1 rounded-md bg-primary/10 px-1.5 py-0.5 align-baseline font-mono text-[11px] font-medium tabular-nums text-primary transition-colors hover:bg-primary/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/80">
							<Play aria-hidden className="h-2.5 w-2.5 fill-current" />
							{children}
						</button>
					)
				}
			}
			const target = webLinkTarget(href)
			return (
				<a
					href={target ?? undefined}
					title={title}
					rel="noreferrer noopener"
					onClick={(event) => {
						stopNavigation(event)
						if (target) openUrl(target).catch((error) => console.error('failed to open link', error))
					}}
					onAuxClick={stopNavigation}>
					{children}
				</a>
			)
		},
	}
}

export default function SafeMarkdown({
	children,
	onSeekTimestamp,
}: {
	children: string | null | undefined
	/** When provided, `[MM:SS]` / `[HH:MM:SS]` references render as clickable playback seek chips. */
	onSeekTimestamp?: (seconds: number) => void
}) {
	const components = useMemo(() => createComponents(onSeekTimestamp), [onSeekTimestamp])
	const content = useMemo(() => (children && onSeekTimestamp ? linkifyTimestamps(children) : children), [children, onSeekTimestamp])
	return (
		<Markdown components={components} disallowedElements={['img']}>
			{content}
		</Markdown>
	)
}
