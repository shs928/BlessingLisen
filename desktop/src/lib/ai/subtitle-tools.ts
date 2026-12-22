import type { AiClient } from './client'
import type { Segment } from '../transcript'

export interface SubtitleTargetLanguage {
	code: string
	name: string
	englishName: string
}

export const SUBTITLE_TARGET_LANGUAGES: SubtitleTargetLanguage[] = [
	{ code: 'zh-CN', name: '简体中文', englishName: 'Simplified Chinese' },
	{ code: 'en', name: 'English', englishName: 'English' },
	{ code: 'ja', name: '日本語', englishName: 'Japanese' },
	{ code: 'ko', name: '한국어', englishName: 'Korean' },
	{ code: 'zh-TW', name: '繁體中文', englishName: 'Traditional Chinese' },
	{ code: 'es', name: 'Español', englishName: 'Spanish' },
	{ code: 'fr', name: 'Français', englishName: 'French' },
	{ code: 'de', name: 'Deutsch', englishName: 'German' },
]

export interface SubtitleBatchProgress {
	done: number
	total: number
}

export interface ProofreadOptions {
	glossary?: string
	batchSize?: number
	onProgress?: (progress: SubtitleBatchProgress) => void
	signal?: AbortSignal
}

export interface TranslateSubtitlesOptions {
	targetLanguage: string
	glossary?: string
	batchSize?: number
	onProgress?: (progress: SubtitleBatchProgress) => void
	signal?: AbortSignal
}

const DEFAULT_BATCH_SIZE = 25

/**
 * Parses an LLM's batch mapping output (`{"0": "...", "1": "..."}`).
 * Handles fenced code blocks, surrounding prose, and numbered-line fallback (`[0] ...` or `0: ...`)
 * so weaker local models still produce reliable 1:1 timestamp-aligned subtitle updates.
 */
export function parseBatchMapping(raw: string, expectedIndices: number[]): Map<number, string> {
	const result = new Map<number, string>()
	const allowed = new Set(expectedIndices)
	const trimmed = raw.trim()

	const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i)
	const candidate = (fenced ? fenced[1] : trimmed).trim()

	const firstBrace = candidate.indexOf('{')
	const lastBrace = candidate.lastIndexOf('}')
	if (firstBrace >= 0 && lastBrace > firstBrace) {
		try {
			const parsed = JSON.parse(candidate.slice(firstBrace, lastBrace + 1)) as unknown
			if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
				for (const [key, value] of Object.entries(parsed as Record<string, unknown>)) {
					const idx = Number(key.replace(/^\s*\[?(\d+)\]?\s*$/, '$1'))
					if (Number.isInteger(idx) && allowed.has(idx) && typeof value === 'string' && value.trim()) {
						result.set(idx, value.trim())
					}
				}
				if (result.size > 0) return result
			}
		} catch {
			// Fall through to line-based parser.
		}
	}

	for (const line of candidate.split(/\r?\n/)) {
		const match = line.match(/^\s*\[?(\d+)\]?\s*[:：.\-)]\s*(.+)$/)
		if (!match) continue
		const idx = Number(match[1])
		const text = match[2].trim().replace(/^"(.*)"$/, '$1')
		if (Number.isInteger(idx) && allowed.has(idx) && text) {
			result.set(idx, text)
		}
	}
	return result
}

function resolveLanguageName(code: string): string {
	return SUBTITLE_TARGET_LANGUAGES.find((lang) => lang.code === code)?.englishName ?? code
}

function buildBatchJson(segments: Segment[], startIndex: number, count: number): Record<string, string> {
	const payload: Record<string, string> = {}
	for (let i = 0; i < count; i++) {
		payload[String(startIndex + i)] = segments[startIndex + i].text.trim()
	}
	return payload
}

/**
 * Batch-proofreads subtitle segments using an LLM while preserving exact 1:1 timestamps.
 * Stores the pre-proofread line in `originalText` so the user can revert in one click.
 */
export async function proofreadSegments(client: AiClient, segments: Segment[], options: ProofreadOptions = {}): Promise<Segment[]> {
	if (segments.length === 0) return segments
	const batchSize = Math.max(1, options.batchSize ?? DEFAULT_BATCH_SIZE)
	const glossary = options.glossary?.trim()
	const updated = segments.map((segment) => ({ ...segment }))
	let done = 0
	options.onProgress?.({ done: 0, total: segments.length })

	for (let start = 0; start < segments.length; start += batchSize) {
		if (options.signal?.aborted) break
		const count = Math.min(batchSize, segments.length - start)
		const indices = Array.from({ length: count }, (_, offset) => start + offset)
		const inputJson = JSON.stringify(buildBatchJson(updated, start, count), null, 2)
		const prompt = [
			'You are a professional subtitle proofreader. Fix speech-to-text typos, homophone errors, missing punctuation, and capitalization in each subtitle line.',
			'Rules:',
			'- Keep the exact same language as the input. Do NOT translate or summarize.',
			'- Keep every numeric key identical and return strictly valid JSON mapping each key to its corrected string.',
			'- Do NOT merge, split, or omit lines. Output ONLY the JSON object.',
			glossary ? `Domain glossary / preferred spellings: ${glossary}` : '',
			`Input JSON:\n${inputJson}`,
		]
			.filter(Boolean)
			.join('\n')

		const reply = await client.ask(prompt)
		if (options.signal?.aborted) break
		const mapping = parseBatchMapping(reply, indices)
		for (const idx of indices) {
			const nextText = mapping.get(idx)
			if (!nextText) continue
			const current = updated[idx]
			if (nextText === current.text.trim()) continue
			const nextSegment: Segment = {
				...current,
				originalText: current.originalText ?? current.text,
				text: nextText,
			}
			delete nextSegment.words
			updated[idx] = nextSegment
		}
		done += count
		options.onProgress?.({ done, total: segments.length })
	}

	return updated
}

/**
 * Batch-translates subtitle segments into `targetLanguage`, storing the result in `segment.translation`
 * so original text and timestamps remain untouched for bilingual display & export.
 */
export async function translateSegments(client: AiClient, segments: Segment[], options: TranslateSubtitlesOptions): Promise<Segment[]> {
	if (segments.length === 0) return segments
	const batchSize = Math.max(1, options.batchSize ?? DEFAULT_BATCH_SIZE)
	const targetName = resolveLanguageName(options.targetLanguage)
	const glossary = options.glossary?.trim()
	const updated = segments.map((segment) => ({ ...segment }))
	let done = 0
	options.onProgress?.({ done: 0, total: segments.length })

	for (let start = 0; start < segments.length; start += batchSize) {
		if (options.signal?.aborted) break
		const count = Math.min(batchSize, segments.length - start)
		const indices = Array.from({ length: count }, (_, offset) => start + offset)
		const inputJson = JSON.stringify(buildBatchJson(updated, start, count), null, 2)
		const prompt = [
			`You are a professional subtitle translator. Translate each subtitle line naturally and concisely into ${targetName}, using neighboring lines as context so terminology and tone stay consistent.`,
			'Rules:',
			'- Keep every numeric key identical and return strictly valid JSON mapping each key to its translated string.',
			'- Keep subtitles concise and easy to read on screen. Output ONLY the JSON object.',
			glossary ? `Terminology / glossary to keep consistent: ${glossary}` : '',
			`Input JSON:\n${inputJson}`,
		]
			.filter(Boolean)
			.join('\n')

		const reply = await client.ask(prompt)
		if (options.signal?.aborted) break
		const mapping = parseBatchMapping(reply, indices)
		for (const idx of indices) {
			const translated = mapping.get(idx)
			if (!translated) continue
			updated[idx] = { ...updated[idx], translation: translated }
		}
		done += count
		options.onProgress?.({ done, total: segments.length })
	}

	return updated
}

/** Restores all segments back to their pre-proofread original text. */
export function revertProofreadSegments(segments: Segment[]): Segment[] {
	return segments.map((segment) => {
		if (segment.originalText === undefined) return segment
		const restored: Segment = { ...segment, text: segment.originalText }
		delete restored.originalText
		return restored
	})
}

/** Removes all translated subtitle lines while keeping the original text intact. */
export function clearSegmentTranslations(segments: Segment[]): Segment[] {
	return segments.map((segment) => {
		if (segment.translation === undefined) return segment
		const next: Segment = { ...segment }
		delete next.translation
		return next
	})
}

export function hasProofreadBackup(segments: Segment[]): boolean {
	return segments.some((segment) => segment.originalText !== undefined)
}

export function hasTranslations(segments: Segment[]): boolean {
	return segments.some((segment) => Boolean(segment.translation?.trim()))
}
