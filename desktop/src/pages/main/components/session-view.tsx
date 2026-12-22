import { motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { useSession } from '../session'
import { useTranscriptViewOptions, type TranscriptTab } from '../hooks/use-transcript-view'
import BatchBanner from './batch-banner'
import FileQueue from './file-queue'
import QueuePausedBanner from './queue-paused-banner'
import SummaryView from './summary-view'
import TranscriptToolbar from './transcript-toolbar'
import TranscriptView from './transcript-view'

export default function SessionView() {
	const { queue, summaries } = useSession()
	const [query, setQuery] = useState('')
	const [tab, setTab] = useState<TranscriptTab>('transcript')
	const options = useTranscriptViewOptions()
	const multiple = queue.jobs.length > 1
	const selected = queue.selectedJob

	useEffect(() => {
		setQuery('')
		setTab('transcript')
	}, [queue.selectedId])

	// A summary that starts, by hand or on its own, opens its tab once so the text is seen arriving.
	useEffect(() => {
		if (!summaries.showSummary) return
		if (summaries.showSummary === queue.selectedId && !options.splitView) setTab('summary')
		summaries.clearShowSummary()
	}, [options.splitView, queue.selectedId, summaries])

	const showSplit =
		options.splitView &&
		Boolean(selected) &&
		(Boolean(selected?.summary) || Boolean(summaries.pending[selected?.id ?? '']) || summaries.enabled) &&
		(selected?.segments.length ?? 0) > 0

	return (
		<motion.div
			initial={{ opacity: 0, y: 8 }}
			animate={{ opacity: 1, y: 0 }}
			transition={{ duration: 0.25, ease: 'easeOut' }}
			className="flex min-h-0 flex-1">
			{multiple && (
				<aside className="hidden w-[264px] shrink-0 border-e border-border md:block">
					<FileQueue />
				</aside>
			)}

			<div className="flex min-h-0 min-w-0 flex-1 flex-col">
				<BatchBanner />
				<QueuePausedBanner />
				<TranscriptToolbar job={selected} query={query} setQuery={setQuery} options={options} tab={tab} setTab={setTab} />
				<div className="min-h-0 flex-1">
					{selected &&
						(showSplit ? (
							<div className="grid h-full min-h-0 grid-cols-1 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
								<div className="min-h-0 min-w-0">
									<TranscriptView job={selected} query={query} options={options} tab="transcript" />
								</div>
								<div className="hidden min-h-0 min-w-0 border-s border-border bg-muted/15 lg:block">
									<SummaryView job={selected} options={options} />
								</div>
							</div>
						) : (
							<TranscriptView job={selected} query={query} options={options} tab={tab} />
						))}
				</div>
			</div>
		</motion.div>
	)
}
