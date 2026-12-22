import { describe, expect, it } from 'vitest'
import { resolveModelDownloadUrls, toHfMirrorUrl } from './model-mirror'

const HF_URL = 'https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-large-v3-turbo.bin'
const MIRROR_URL = 'https://hf-mirror.com/ggerganov/whisper.cpp/resolve/main/ggml-large-v3-turbo.bin'
const GH_URL = 'https://github.com/thewh1teagle/vibe/releases/download/model-files-v1.0/ggml-large-v3-turbo.bin'

describe('toHfMirrorUrl', () => {
	it('rewrites huggingface.co URLs while preserving path and query', () => {
		expect(toHfMirrorUrl(`${HF_URL}?download=true`)).toBe(`${MIRROR_URL}?download=true`)
	})

	it('returns null for non-HuggingFace or invalid URLs', () => {
		expect(toHfMirrorUrl(GH_URL)).toBeNull()
		expect(toHfMirrorUrl('not a url')).toBeNull()
	})
})

describe('resolveModelDownloadUrls', () => {
	it('puts hf-mirror first and keeps original + existing mirrors as fallbacks when enabled', () => {
		const resolved = resolveModelDownloadUrls(HF_URL, [GH_URL], true)
		expect(resolved.url).toBe(MIRROR_URL)
		expect(resolved.mirrors).toEqual([HF_URL, GH_URL])
	})

	it('keeps primary URL first and appends hf-mirror as fallback when disabled', () => {
		const resolved = resolveModelDownloadUrls(HF_URL, [GH_URL], false)
		expect(resolved.url).toBe(HF_URL)
		expect(resolved.mirrors).toEqual([GH_URL, MIRROR_URL])
	})

	it('leaves non-HuggingFace URLs unchanged', () => {
		const resolved = resolveModelDownloadUrls(GH_URL, [], true)
		expect(resolved.url).toBe(GH_URL)
		expect(resolved.mirrors).toEqual([])
	})

	it('keeps direct domestic COS primary URL ahead of hf-mirror fallback', () => {
		const cosUrl = 'https://blessing-lisen-1300082239.cos.ap-guangzhou.myqcloud.com/models/ggml-large-v3-turbo.bin'
		const resolved = resolveModelDownloadUrls(cosUrl, [HF_URL, GH_URL], true)
		expect(resolved.url).toBe(cosUrl)
		expect(resolved.mirrors).toEqual([MIRROR_URL, HF_URL, GH_URL])
	})
})
