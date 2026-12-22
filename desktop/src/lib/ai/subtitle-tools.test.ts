import { describe, expect, it, vi } from 'vitest'
import type { AiClient } from './client'
import type { Segment } from '../transcript'
import {
	clearSegmentTranslations,
	hasProofreadBackup,
	hasTranslations,
	parseBatchMapping,
	proofreadSegments,
	revertProofreadSegments,
	translateSegments,
} from './subtitle-tools'

const sampleSegments: Segment[] = [
	{ start: 0, stop: 250, text: 'hello wrld', words: [{ start: 0, stop: 100, text: 'hello' }] },
	{ start: 260, stop: 500, text: 'this is a test' },
	{ start: 510, stop: 800, text: 'thank you' },
]

describe('parseBatchMapping', () => {
	it('parses fenced JSON objects and ignores unexpected keys', () => {
		const raw = 'Here is the result:\n```json\n{"0": "Hello world.", "1": "This is a test.", "99": "ignored"}\n```'
		const map = parseBatchMapping(raw, [0, 1])
		expect(map.get(0)).toBe('Hello world.')
		expect(map.get(1)).toBe('This is a test.')
		expect(map.has(99)).toBe(false)
	})

	it('falls back to numbered lines when the model skips JSON', () => {
		const raw = '[0]: 你好世界\n1. 这是一个测试'
		const map = parseBatchMapping(raw, [0, 1])
		expect(map.get(0)).toBe('你好世界')
		expect(map.get(1)).toBe('这是一个测试')
	})
})

describe('proofreadSegments & revertProofreadSegments', () => {
	it('updates text in batches, stores originalText backup, and reverts cleanly', async () => {
		const ask = vi
			.fn()
			.mockResolvedValueOnce('{"0": "Hello world.", "1": "This is a test."}')
			.mockResolvedValueOnce('{"2": "Thank you."}')
		const client: AiClient = { ask, stream: vi.fn() }
		const progress: Array<{ done: number; total: number }> = []

		const result = await proofreadSegments(client, sampleSegments, {
			glossary: 'Whisper, Tauri',
			batchSize: 2,
			onProgress: (p) => progress.push(p),
		})

		expect(ask).toHaveBeenCalledTimes(2)
		expect(ask.mock.calls[0][0]).toContain('Whisper, Tauri')
		expect(result[0].text).toBe('Hello world.')
		expect(result[0].originalText).toBe('hello wrld')
		expect(result[0].words).toBeUndefined()
		expect(result[0].start).toBe(0)
		expect(result[2].text).toBe('Thank you.')
		expect(hasProofreadBackup(result)).toBe(true)
		expect(progress).toEqual([
			{ done: 0, total: 3 },
			{ done: 2, total: 3 },
			{ done: 3, total: 3 },
		])

		const reverted = revertProofreadSegments(result)
		expect(reverted[0].text).toBe('hello wrld')
		expect(reverted[0].originalText).toBeUndefined()
		expect(hasProofreadBackup(reverted)).toBe(false)
	})
})

describe('translateSegments & clearSegmentTranslations', () => {
	it('adds translation field without altering original text and clears cleanly', async () => {
		const ask = vi.fn().mockResolvedValue('{"0": "你好世界", "1": "这是一个测试", "2": "谢谢"}')
		const client: AiClient = { ask, stream: vi.fn() }

		const translated = await translateSegments(client, sampleSegments, { targetLanguage: 'zh-CN', batchSize: 10 })
		expect(translated[0].text).toBe('hello wrld')
		expect(translated[0].translation).toBe('你好世界')
		expect(translated[2].translation).toBe('谢谢')
		expect(hasTranslations(translated)).toBe(true)

		const cleared = clearSegmentTranslations(translated)
		expect(cleared[0].translation).toBeUndefined()
		expect(hasTranslations(cleared)).toBe(false)
	})
})
