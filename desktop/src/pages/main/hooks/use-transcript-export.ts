import { invoke } from '@tauri-apps/api/core'
import { dirname, downloadDir, join } from '@tauri-apps/api/path'
import * as clipboard from '@tauri-apps/plugin-clipboard-manager'
import * as dialog from '@tauri-apps/plugin-dialog'
import * as fs from '@tauri-apps/plugin-fs'
import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { m } from '~/paraglide/messages.js'
import { formatExtensions, type TextFormat } from '~/components/format-select'
import { openPath } from '~/lib/app'
import * as config from '~/lib/config'
import { toDocx } from '~/lib/docx'
import { projectExportFilename } from '~/lib/project-name'
import { transcriptToPdf } from '~/lib/pdf/transcript-pdf'
import {
	segmentsForFormat,
	serializeTranscriptExport,
	type SubtitleLanguageMode,
	type TranscriptExportContent,
	type TranscriptExportOptions,
} from '~/lib/transcript-export'
import type { Segment, SpeakerNames } from '~/lib/transcript'
import type { LinesMode } from '~/lib/transcript-grouping'
import type { NamedPath } from '~/lib/types'
import { CONFIG_KEYS } from '~/lib/config-keys'
import { usePersisted } from '~/lib/config-store'
import { usePreferenceProvider } from '~/providers/preference'

interface UseTranscriptExportOptions {
	enabled?: boolean
	/** Overrides the app's text direction for this export only. */
	direction?: 'rtl' | 'ltr'
	segments: Segment[]
	summary?: string
	file: NamedPath | null
	format: TextFormat
	content: TranscriptExportContent
	showTimestamps: boolean
	showSpeakers: boolean
	subtitleMode?: SubtitleLanguageMode
	speakerNames?: SpeakerNames
}

export function useTranscriptExport({
	enabled = true,
	direction,
	segments: stored,
	summary,
	file,
	format,
	content,
	showTimestamps,
	showSpeakers,
	subtitleMode = 'bilingual',
	speakerNames,
}: UseTranscriptExportOptions) {
	const preference = usePreferenceProvider()
	const speakerLabel = m.speakerPrefix()
	const [exportingVideo, setExportingVideo] = useState<'soft' | 'hard' | null>(null)
	// A readable format is written the way the transcript reads on screen; subtitles and data keep the engine's lines.
	const [lines] = usePersisted<LinesMode>(CONFIG_KEYS.transcriptLines, 'original')
	const segments = useMemo(() => segmentsForFormat(format, stored, lines), [format, stored, lines])
	const isVideoSource = useMemo(() => {
		if (!file?.path) return false
		const lower = file.path.toLowerCase()
		return config.videoExtensions.some((ext) => lower.endsWith(`.${ext}`))
	}, [file?.path])
	const serializerOptions = useMemo<TranscriptExportOptions>(
		() => ({
			content,
			showTimestamps,
			showSpeakers,
			speakerLabel,
			speakerNames,
			title: file?.name ?? '',
			direction: direction ?? preference.textAreaDirection,
			theme: preference.exportOptions.theme,
			subtitleMode,
		}),
		[
			content,
			direction,
			file?.name,
			preference.exportOptions.theme,
			preference.textAreaDirection,
			showSpeakers,
			showTimestamps,
			speakerLabel,
			speakerNames,
			subtitleMode,
		],
	)
	const preview = useMemo(
		() => (enabled ? serializeTranscriptExport(format, segments, summary, serializerOptions) : ''),
		[enabled, format, segments, serializerOptions, summary],
	)
	const renderedPreview = useMemo(
		() =>
			enabled && (format === 'html' || format === 'docx' || format === 'pdf')
				? serializeTranscriptExport('html', segments, summary, serializerOptions)
				: undefined,
		[enabled, format, segments, serializerOptions, summary],
	)

	const copy = useCallback(async () => {
		await clipboard.writeText(preview)
		toast.success(m.exportCopied(), { position: 'bottom-center' })
	}, [preview])

	const save = useCallback(async () => {
		if (!file || (segments.length === 0 && !summary)) return false
		const extension = formatExtensions[format].slice(1)
		const suggestedName = projectExportFilename(file.name, extension)
		let defaultDirectory = await dirname(file.path)
		try {
			defaultDirectory = await downloadDir()
		} catch {
			// Some platforms may not expose a Downloads directory; use the transcript's folder.
		}
		const defaultPath = await join(defaultDirectory, suggestedName)
		const target = await dialog.save({
			filters: [{ name: '', extensions: [extension] }],
			canCreateDirectories: true,
			defaultPath,
		})
		if (!target) return false

		if (format === 'pdf') {
			const bytes = await transcriptToPdf(segments, summary ?? '', serializerOptions, {
				transcript: m.exportTranscript(),
				summary: m.exportSummary(),
			})
			await fs.writeFile(target, bytes)
		} else if (format === 'docx') {
			const document = await toDocx(file.name, segments, serializerOptions.direction, speakerLabel, {
				content,
				showTimestamps,
				showSpeakers,
				speakerNames,
				summary,
				transcriptLabel: m.exportTranscript(),
				summaryLabel: m.exportSummary(),
			})
			await fs.writeFile(target, new Uint8Array(await document.arrayBuffer()))
		} else {
			// This is the exact string shown in the live preview.
			await fs.writeTextFile(target, preview)
		}

		toast.success(m.saveSuccess(), {
			description: suggestedName,
			position: 'bottom-center',
			action: { label: m.showInFolder(), onClick: () => openPath({ name: '', path: target }) },
		})
		return true
	}, [
		content,
		file,
		format,
		preference.textAreaDirection,
		preference.theme,
		preview,
		segments,
		serializerOptions,
		showSpeakers,
		showTimestamps,
		speakerLabel,
		speakerNames,
		summary,
	])

	const exportVideo = useCallback(
		async (mode: 'soft' | 'hard') => {
			if (!file || !isVideoSource || stored.length === 0 || exportingVideo) return false
			const outExt = mode === 'soft' ? 'mkv' : 'mp4'
			const subtitleFormat: TextFormat = mode === 'soft' ? 'ass' : 'ass'
			const subtitleContent = serializeTranscriptExport(subtitleFormat, stored, undefined, {
				...serializerOptions,
				content: 'transcript',
				showTimestamps: true,
			})
			let defaultDirectory = await dirname(file.path)
			try {
				defaultDirectory = await downloadDir()
			} catch {
				// fallback to source folder
			}
			const suggestedName = projectExportFilename(`${file.name}-${mode === 'soft' ? 'softsub' : 'hardsub'}`, outExt)
			const target = await dialog.save({
				filters: [{ name: outExt.toUpperCase(), extensions: [outExt, 'mp4', 'mkv'] }],
				canCreateDirectories: true,
				defaultPath: await join(defaultDirectory, suggestedName),
			})
			if (!target) return false

			setExportingVideo(mode)
			try {
				const targetExt = target.toLowerCase().endsWith('.mp4') || target.toLowerCase().endsWith('.mov') ? 'srt' : 'ass'
				const finalSub =
					mode === 'soft' && targetExt === 'srt'
						? serializeTranscriptExport('srt', stored, undefined, { ...serializerOptions, content: 'transcript', showTimestamps: true })
						: subtitleContent
				await invoke<string>('export_video_with_subtitles', {
					videoPath: file.path,
					subtitleContent: finalSub,
					subtitleExt: mode === 'soft' ? targetExt : 'ass',
					outputPath: target,
					mode,
				})
				toast.success(m.exportVideoSuccess(), {
					description: suggestedName,
					position: 'bottom-center',
					action: { label: m.showInFolder(), onClick: () => openPath({ name: '', path: target }) },
				})
				return true
			} catch (error) {
				console.error('video subtitle export failed:', error)
				toast.error(`${m.exportVideoFailed()}: ${String(error)}`, { position: 'bottom-center' })
				return false
			} finally {
				setExportingVideo(null)
			}
		},
		[exportingVideo, file, isVideoSource, serializerOptions, stored],
	)

	return { preview, renderedPreview, copy, save, isVideoSource, exportingVideo, exportVideo }
}
