import { Languages, RotateCcw, Settings, Sparkles, Trash2, Wand2 } from 'lucide-react'
import { useRef, useState } from 'react'
import { toast } from 'sonner'
import { m } from '~/paraglide/messages.js'
import { Button } from '~/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '~/components/ui/dialog'
import { Label } from '~/components/ui/label'
import { Progress } from '~/components/ui/progress'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '~/components/ui/select'
import { Spinner } from '~/components/ui/spinner'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '~/components/ui/tabs'
import { Textarea } from '~/components/ui/textarea'
import {
	SUBTITLE_TARGET_LANGUAGES,
	clearSegmentTranslations,
	createClient,
	hasProofreadBackup,
	hasTranslations,
	proofreadSegments,
	revertProofreadSegments,
	translateSegments,
	type SubtitleBatchProgress,
} from '~/lib/ai'
import { usePreferenceProvider } from '~/providers/preference'
import type { Job } from '../hooks/use-transcribe-queue'
import { useSession } from '../session'

interface SubtitleAiDialogProps {
	job: Job | null
	open: boolean
	onOpenChange: (open: boolean) => void
}

export default function SubtitleAiDialog({ job, open, onOpenChange }: SubtitleAiDialogProps) {
	const preference = usePreferenceProvider()
	const { queue } = useSession()
	const [tab, setTab] = useState<'proofread' | 'translate'>('proofread')
	const [running, setRunning] = useState(false)
	const [progress, setProgress] = useState<SubtitleBatchProgress | null>(null)
	const [error, setError] = useState<string | null>(null)
	const abortRef = useRef<AbortController | null>(null)

	const { connection } = preference.ai
	const missingKey =
		(connection.platform === 'claude' && !connection.claudeApiKey.trim()) ||
		(connection.platform === 'openai' &&
			!connection.openaiApiKey.trim() &&
			!connection.openaiBaseUrl.includes('localhost') &&
			!connection.openaiBaseUrl.includes('127.0.0.1'))

	const segments = job?.segments ?? []
	const canRevert = hasProofreadBackup(segments)
	const canClearTranslation = hasTranslations(segments)

	function openAiSettings() {
		onOpenChange(false)
		window.dispatchEvent(new CustomEvent('vibe:open-settings', { detail: { scrollTo: 'ai' } }))
	}

	function cancelRun() {
		abortRef.current?.abort()
	}

	async function runProofread() {
		if (!job || running || segments.length === 0) return
		const controller = new AbortController()
		abortRef.current = controller
		setRunning(true)
		setError(null)
		setProgress({ done: 0, total: segments.length })
		try {
			const client = createClient(connection)
			const updated = await proofreadSegments(client, segments, {
				glossary: preference.subtitleGlossary,
				onProgress: setProgress,
				signal: controller.signal,
			})
			queue.setSegments(job.id, updated)
			if (!controller.signal.aborted) {
				toast.success(m.subtitleAiProofreadDone(), { position: 'bottom-center' })
				onOpenChange(false)
			}
		} catch (err) {
			console.error('subtitle proofread failed:', err)
			setError(err instanceof Error ? err.message : String(err))
		} finally {
			abortRef.current = null
			setRunning(false)
			setProgress(null)
		}
	}

	async function runTranslate() {
		if (!job || running || segments.length === 0) return
		const controller = new AbortController()
		abortRef.current = controller
		setRunning(true)
		setError(null)
		setProgress({ done: 0, total: segments.length })
		try {
			const client = createClient(connection)
			const updated = await translateSegments(client, segments, {
				targetLanguage: preference.subtitleTargetLanguage,
				glossary: preference.subtitleGlossary,
				onProgress: setProgress,
				signal: controller.signal,
			})
			queue.setSegments(job.id, updated)
			if (!controller.signal.aborted) {
				toast.success(m.subtitleAiTranslateDone(), { position: 'bottom-center' })
				onOpenChange(false)
			}
		} catch (err) {
			console.error('subtitle translation failed:', err)
			setError(err instanceof Error ? err.message : String(err))
		} finally {
			abortRef.current = null
			setRunning(false)
			setProgress(null)
		}
	}

	function handleRevert() {
		if (!job) return
		queue.setSegments(job.id, revertProofreadSegments(segments))
		toast.success(m.subtitleAiReverted(), { position: 'bottom-center' })
	}

	function handleClearTranslations() {
		if (!job) return
		queue.setSegments(job.id, clearSegmentTranslations(segments))
		toast.success(m.subtitleAiTranslationsCleared(), { position: 'bottom-center' })
	}

	const percent = progress && progress.total > 0 ? Math.round((progress.done / progress.total) * 100) : 0

	return (
		<Dialog open={open} onOpenChange={(next) => (!running ? onOpenChange(next) : undefined)}>
			<DialogContent className="max-w-lg rounded-2xl border-border/60 bg-card/98 p-6 shadow-2xl">
				<DialogHeader>
					<DialogTitle className="flex items-center gap-2 text-lg font-semibold">
						<Sparkles className="h-4 w-4 text-primary" />
						{m.subtitleAiTitle()}
					</DialogTitle>
					<DialogDescription>{m.subtitleAiDescription()}</DialogDescription>
				</DialogHeader>

				{missingKey && (
					<div className="flex items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-foreground">
						<span>{m.subtitleAiNeedConfig()}</span>
						<Button type="button" variant="outline" size="sm" onClick={openAiSettings} className="h-7 shrink-0 rounded-lg text-xs">
							<Settings className="h-3.5 w-3.5" />
							{m.openAiSettings()}
						</Button>
					</div>
				)}

				<Tabs value={tab} onValueChange={(v) => setTab(v as 'proofread' | 'translate')} className="space-y-4">
					<TabsList className="grid w-full grid-cols-2 rounded-xl">
						<TabsTrigger value="proofread" disabled={running} className="gap-1.5 rounded-lg">
							<Wand2 className="h-3.5 w-3.5" />
							{m.subtitleAiProofreadTab()}
						</TabsTrigger>
						<TabsTrigger value="translate" disabled={running} className="gap-1.5 rounded-lg">
							<Languages className="h-3.5 w-3.5" />
							{m.subtitleAiTranslateTab()}
						</TabsTrigger>
					</TabsList>

					<TabsContent value="proofread" className="space-y-4">
						<p className="text-xs leading-relaxed text-muted-foreground">{m.subtitleAiProofreadInfo()}</p>

						<div className="space-y-1.5">
							<Label htmlFor="subtitle-glossary-proofread" className="text-xs font-medium text-foreground">
								{m.subtitleAiGlossaryLabel()}
							</Label>
							<Textarea
								id="subtitle-glossary-proofread"
								value={preference.subtitleGlossary}
								onChange={(e) => preference.setSubtitleGlossary(e.target.value)}
								placeholder={m.subtitleAiGlossaryPlaceholder()}
								disabled={running}
								className="min-h-[76px] resize-none rounded-xl bg-muted/40 text-xs"
							/>
						</div>

						{running && progress && (
							<div className="space-y-2 rounded-xl border border-border/60 bg-muted/30 p-3">
								<div className="flex items-center justify-between text-xs text-muted-foreground">
									<span className="flex items-center gap-2">
										<Spinner className="h-3.5 w-3.5" />
										{m.subtitleAiProgress({ done: String(progress.done), total: String(progress.total) })}
									</span>
									<span className="font-mono tabular-nums">{percent}%</span>
								</div>
								<Progress value={percent} className="h-1.5" />
							</div>
						)}

						{error && <p className="rounded-lg bg-destructive/10 px-3 py-2 text-xs text-destructive">{error}</p>}

						<div className="flex items-center gap-2">
							{running ? (
								<Button type="button" variant="destructive" onClick={cancelRun} className="flex-1 rounded-xl">
									{m.cancel()}
								</Button>
							) : (
								<Button
									type="button"
									onClick={() => void runProofread()}
									disabled={segments.length === 0 || missingKey}
									className="flex-1 rounded-xl">
									<Wand2 className="h-4 w-4" />
									{m.subtitleAiRunProofread({ count: String(segments.length) })}
								</Button>
							)}
							{canRevert && !running && (
								<Button type="button" variant="outline" onClick={handleRevert} className="rounded-xl">
									<RotateCcw className="h-3.5 w-3.5" />
									{m.subtitleAiRevert()}
								</Button>
							)}
						</div>
					</TabsContent>

					<TabsContent value="translate" className="space-y-4">
						<p className="text-xs leading-relaxed text-muted-foreground">{m.subtitleAiTranslateInfo()}</p>

						<div className="space-y-1.5">
							<Label className="text-xs font-medium text-foreground">{m.subtitleAiTargetLanguage()}</Label>
							<Select
								value={preference.subtitleTargetLanguage}
								onValueChange={preference.setSubtitleTargetLanguage}
								disabled={running}>
								<SelectTrigger className="rounded-xl">
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									{SUBTITLE_TARGET_LANGUAGES.map((lang) => (
										<SelectItem key={lang.code} value={lang.code}>
											{lang.name} ({lang.englishName})
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>

						<div className="space-y-1.5">
							<Label htmlFor="subtitle-glossary-translate" className="text-xs font-medium text-foreground">
								{m.subtitleAiGlossaryLabel()}
							</Label>
							<Textarea
								id="subtitle-glossary-translate"
								value={preference.subtitleGlossary}
								onChange={(e) => preference.setSubtitleGlossary(e.target.value)}
								placeholder={m.subtitleAiGlossaryPlaceholder()}
								disabled={running}
								className="min-h-[68px] resize-none rounded-xl bg-muted/40 text-xs"
							/>
						</div>

						{running && progress && (
							<div className="space-y-2 rounded-xl border border-border/60 bg-muted/30 p-3">
								<div className="flex items-center justify-between text-xs text-muted-foreground">
									<span className="flex items-center gap-2">
										<Spinner className="h-3.5 w-3.5" />
										{m.subtitleAiProgress({ done: String(progress.done), total: String(progress.total) })}
									</span>
									<span className="font-mono tabular-nums">{percent}%</span>
								</div>
								<Progress value={percent} className="h-1.5" />
							</div>
						)}

						{error && <p className="rounded-lg bg-destructive/10 px-3 py-2 text-xs text-destructive">{error}</p>}

						<div className="flex items-center gap-2">
							{running ? (
								<Button type="button" variant="destructive" onClick={cancelRun} className="flex-1 rounded-xl">
									{m.cancel()}
								</Button>
							) : (
								<Button
									type="button"
									onClick={() => void runTranslate()}
									disabled={segments.length === 0 || missingKey}
									className="flex-1 rounded-xl">
									<Languages className="h-4 w-4" />
									{m.subtitleAiRunTranslate({ count: String(segments.length) })}
								</Button>
							)}
							{canClearTranslation && !running && (
								<Button type="button" variant="outline" onClick={handleClearTranslations} className="rounded-xl">
									<Trash2 className="h-3.5 w-3.5" />
									{m.subtitleAiClearTranslations()}
								</Button>
							)}
						</div>
					</TabsContent>
				</Tabs>
			</DialogContent>
		</Dialog>
	)
}
