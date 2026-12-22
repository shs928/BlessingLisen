export const aboutURL = 'https://github.com/shs928/BlessingLisen'
export const repoURL = 'https://github.com/shs928/BlessingLisen'
export const updateVersionURL = 'https://github.com/shs928/BlessingLisen/releases/latest'
/** The model catalog, kept in the repository so updates can reach installed apps when online. */
export const modelCatalogURL = 'https://raw.githubusercontent.com/shs928/BlessingLisen/main/desktop/src/lib/models.json'
/** Release notes on GitHub Releases. */
export const changelogURL = (version?: string) =>
	version ? `https://github.com/shs928/BlessingLisen/releases/tag/v${version}` : 'https://github.com/shs928/BlessingLisen/releases'
export const storeFilename = 'app_config.json'

/** What the catalog knows about a finished download, beyond the bytes themselves. */
export interface ModelIntegrity {
	/** Exact size in bytes of the published artifact. */
	size?: number
	/** Lowercase hex SHA-256 of the published artifact. */
	sha256?: string
}

/** One downloadable model. Catalog entries (`desktop/src/lib/models.json`) carry integrity metadata;
 * a URL the user pastes into settings, or an unverified `lisen://download/?url=` link, does not and
 * falls back to the size and magic-byte checks the backend runs on every download. */
export interface ModelDownload extends ModelIntegrity {
	url: string
}

export const embeddingModelFilename = 'wespeaker_en_voxceleb_CAM++.onnx'
export const segmentModelFilename = 'segmentation-3.0.onnx'

/**
 * The download address, size and hash of this file and of `vadModelFilename` live in the `helperModels`
 * section of the model catalog; a test keeps the filenames here equal to the catalog's.
 *
 * Diarization runs NVIDIA Nemotron-3-Diarization (up to 8 speakers) on ggml, a GGUF exported from
 * the HF safetensors by `server/crates/nemotron-diarize-rs/scripts/export.py --dtype q8_0`.
 * Q8_0 matches F32 segments on our checks at a quarter of the size.
 *
 * Mirrored into the vibe-app org from `nvidia/Nemotron-3-Diarization` (OpenMDW 1.1).
 *
 * Anyone upgrading has speaker recognition on with this file missing: the transcription queue
 * runs the same download gate as the switch before the run. The models they had before stay
 * untouched — see `legacyDiarizeModelFilenames`.
 */
export const diarizeModelFilename = 'nemotron-3-diarization-Q8_0.gguf'
/**
 * Diarization models earlier releases downloaded. Nothing reads them; they are listed only so the
 * Sortformer GGUF never shows up as a transcription model. The older 492 MB `.onnx` needs no entry:
 * it is not a `.gguf`/`.bin`, so the model listing never sees it. Deleting them is left to users.
 */
export const legacyDiarizeModelFilenames = ['diar_streaming_sortformer_4spk-v2.q8_0.gguf']
/** Must match `VAD_MODEL_FILENAME` in `src-tauri/src/handoff/transcribe.rs`. */
export const vadModelFilename = 'ggml-silero-v6.2.0.bin'

export const llmApiKeyUrl = 'https://console.anthropic.com/settings/keys'
export const llmDefaultMaxTokens = 8192 // https://docs.anthropic.com/en/docs/about-claude/models
export const llmLimitsUrl = 'https://console.anthropic.com/settings/limits'
export const llmCostUrl = 'https://console.anthropic.com/settings/cost'

export const ytDlpAssetNames: Record<string, string> = {
	'windows-x86_64': 'yt-dlp.exe',
	'windows-aarch64': 'yt-dlp_arm64.exe',
	'linux-x86_64': 'yt-dlp_linux',
	'linux-aarch64': 'yt-dlp_linux_aarch64',
	'macos-x86_64': 'yt-dlp_macos',
	'macos-aarch64': 'yt-dlp_macos',
}

export const videoExtensions = ['mp4', 'mkv', 'avi', 'mov', 'wmv', 'webm', 'mxf']
export const audioExtensions = ['mp3', 'wav', 'aac', 'flac', 'oga', 'ogg', 'opic', 'opus', 'm4a', 'm4b', 'wma']
export const themes = ['light', 'dark']
export const defaultAutoSummarizeOnFinish = false

/**
 * Default dictation shortcut: Option+Space on macOS, Ctrl+Space elsewhere. Resolved on call rather
 * than at module scope: reading the platform at import time makes this file unimportable outside a
 * webview (and untestable).
 */
export function getDefaultHotkeyShortcut() {
	const isMac = navigator.platform.toUpperCase().includes('MAC')
	return isMac ? 'Alt+Space' : 'Ctrl+Space'
}

/** Global recording uses one portable accelerator on every desktop platform. */
export function getDefaultRecordingShortcut() {
	return 'CmdOrCtrl+Shift+R'
}
