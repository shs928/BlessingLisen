import { CONFIG_KEYS } from './config-keys'
import { readConfig } from './config-store'

export const HF_ORIGIN = 'https://huggingface.co'
export const HF_MIRROR_ORIGIN = 'https://hf-mirror.com'

/**
 * Rewrites a Hugging Face URL to its `hf-mirror.com` equivalent, or returns null when the URL
 * points elsewhere. Preserves path, query and fragment verbatim so SHA-256 verification stays identical.
 */
export function toHfMirrorUrl(url: string): string | null {
	try {
		const parsed = new URL(url)
		if (parsed.origin !== HF_ORIGIN) return null
		return `${HF_MIRROR_ORIGIN}${parsed.pathname}${parsed.search}${parsed.hash}`
	} catch {
		return null
	}
}

/** Whether the user's browser/system locale suggests mainland/Chinese network conditions by default. */
export function defaultPreferChinaMirror(): boolean {
	try {
		const lang = (typeof navigator !== 'undefined' ? navigator.language : '').toLowerCase()
		return lang.startsWith('zh')
	} catch {
		return false
	}
}

export function shouldPreferChinaMirror(): boolean {
	return readConfig<boolean>(CONFIG_KEYS.useChinaMirror, defaultPreferChinaMirror())
}

/**
 * Builds the primary URL and ordered fallback mirrors for a model download.
 *
 * - When `preferChinaMirror` is true, any `hf-mirror.com` URL is tried first and the original
 *   Hugging Face URL (plus existing mirrors) stays in `mirrors` as automatic fallback.
 * - When `preferChinaMirror` is false, the original URL stays first and `hf-mirror.com` is
 *   appended to `mirrors` as an extra fallback if Hugging Face is unreachable.
 */
export function resolveModelDownloadUrls(
	primaryUrl: string,
	existingMirrors: string[] = [],
	preferChinaMirror: boolean = shouldPreferChinaMirror(),
): { url: string; mirrors: string[] } {
	const raw = [primaryUrl, ...existingMirrors].filter(Boolean)
	const hfMirrors: string[] = []
	for (const candidate of raw) {
		const mirrored = toHfMirrorUrl(candidate)
		if (mirrored && !hfMirrors.includes(mirrored)) hfMirrors.push(mirrored)
	}

	const ordered = preferChinaMirror ? [...hfMirrors, ...raw] : [...raw, ...hfMirrors]
	const deduped: string[] = []
	for (const item of ordered) {
		if (!deduped.includes(item)) deduped.push(item)
	}

	const [url = primaryUrl, ...mirrors] = deduped
	return { url, mirrors }
}
