'use client'

import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowUpRight, AudioLines, Check, Download, ImagePlus, Loader2, RefreshCw, Video } from './voice-studio-icons'
import { VideoPreviewPlayer } from '@/components/pictura/video-preview-player'
import { VideoDownloadModal } from '@/components/pictura/video-download-modal'
import { VoiceSignal } from '@/components/pictura/voice-studio-primitives'
import { LIP_SYNC_MAX_BYTES, LIP_SYNC_MAX_SECONDS, type LipSyncJob } from '@/lib/lip-sync-config'
import type { StudioGenerationItem } from '@/lib/voice-studio-utils'

function sessionHeaders(): Record<string, string> {
  const token = localStorage.getItem('pictura_session')
  return token ? { Authorization: `Bearer ${token}` } : {}
}
const isActive = (job: LipSyncJob | null) =>
  Boolean(job && !['completed', 'failed'].includes(job.status))

export function VoiceLipSyncStudio({ audioHistory = [], credits, onBack }: {
  audioHistory?: StudioGenerationItem[]
  credits: number
  onBack: () => void
}) {
  const [image, setImage] = useState<File | null>(null)
  const [imageUrl, setImageUrl] = useState('')
  const [audio, setAudio] = useState<File | null>(null)
  const [audioUrl, setAudioUrl] = useState('')
  const [audioSource, setAudioSource] = useState('upload')
  const [consent, setConsent] = useState(false)
  const [job, setJob] = useState<LipSyncJob | null>(null)
  const [busy, setBusy] = useState(false)
  const [recovering, setRecovering] = useState(true)
  const [notice, setNotice] = useState('')
  const [downloadOpen, setDownloadOpen] = useState(false)
  const [checkVersion, setCheckVersion] = useState(0)
  const submitting = useRef(false)
  const requestId = useRef<string | null>(null)
  const availableAudio = audioHistory.filter(item =>
    (item.type === 'tts' || item.type === 'clone') && item.audioUrl)
  const active = isActive(job)

  useEffect(() => {
    if (!image) { setImageUrl(''); return }
    const url = URL.createObjectURL(image)
    setImageUrl(url)
    return () => URL.revokeObjectURL(url)
  }, [image])
  useEffect(() => {
    if (!audio) { setAudioUrl(''); return }
    const url = URL.createObjectURL(audio)
    setAudioUrl(url)
    return () => URL.revokeObjectURL(url)
  }, [audio])

  // Durable recovery, not a new submission: switching tools/reloading is safe.
  useEffect(() => {
    const controller = new AbortController()
    fetch('/api/generate/lip-sync', { headers: sessionHeaders(), signal: controller.signal, cache: 'no-store' })
      .then(async response => {
        const data = await response.json()
        if (!response.ok) throw new Error(data.error || 'Unable to recover your saved job.')
        setJob(data.job || null)
        if (data.warning) setNotice(data.warning)
        setRecovering(false)
      }).catch(error => {
        if (!controller.signal.aborted) {
          setNotice(error.message)
          // Fail closed until recovery succeeds; do not risk a second debit.
        }
      })
    return () => controller.abort()
  }, [checkVersion])

  useEffect(() => {
    if (!job || !['queued', 'processing', 'submitting'].includes(job.status)) return
    const controller = new AbortController()
    let timer: ReturnType<typeof setTimeout>
    let checks = 0
    const check = async () => {
      try {
        const response = await fetch(`/api/generate/lip-sync?id=${job.id}`, {
          headers: sessionHeaders(), cache: 'no-store', signal: controller.signal,
        })
        const data = await response.json()
        if (!response.ok) throw new Error(data.error || 'Status is temporarily unavailable.')
        if (data.job) setJob(data.job)
        setNotice(data.warning || '')
        if (data.job && !['queued', 'processing', 'submitting'].includes(data.job.status)) return
      } catch (error) {
        if (controller.signal.aborted) return
        setNotice(error instanceof Error ? error.message : 'Unable to check status.')
      }
      // Stop unattended polling after 15 minutes; the durable job is not failed.
      if (++checks < 180 && !controller.signal.aborted) timer = setTimeout(check, 5000)
      else if (!controller.signal.aborted) setNotice('Still working. Your job is saved. Check status again when you are ready.')
    }
    timer = setTimeout(check, 3000)
    return () => { controller.abort(); clearTimeout(timer) }
  }, [job?.id, job?.status, checkVersion])

  async function chooseStudioAudio(id: string) {
    setAudioSource(id)
    setAudio(null)
    if (id === 'upload') return
    const item = availableAudio.find(candidate => candidate.id === id)
    if (!item?.audioUrl) return
    setBusy(true)
    setNotice('')
    try {
      // Only existing local studio blobs, not arbitrary server-side URL fetches.
      const response = await fetch(item.audioUrl)
      if (!response.ok) throw new Error('This audio is no longer available. Generate it again or upload a clip.')
      const blob = await response.blob()
      setAudio(new File([blob], `${item.voiceName}.${item.format}`, { type: blob.type }))
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Unable to load studio audio.')
    } finally { setBusy(false) }
  }

  async function generate() {
    if (!image || !audio || !consent || active || submitting.current || recovering) return
    if (image.size + audio.size > LIP_SYNC_MAX_BYTES) {
      setNotice('Portrait and audio must be under 4 MB combined.')
      return
    }
    submitting.current = true
    setBusy(true)
    setNotice('')
    // Retain this ID after a transport error: retrying cannot create a second job.
    const id = requestId.current || crypto.randomUUID()
    requestId.current = id
    const form = new FormData()
    form.append('id', id)
    form.append('image', image)
    form.append('audio', audio)
    form.append('consent', 'true')
    try {
      const response = await fetch('/api/generate/lip-sync', {
        method: 'POST', headers: sessionHeaders(), body: form,
      })
      const data = await response.json()
      if (data.job) {
        setJob(data.job)
        requestId.current = null
      }
      if (!response.ok && !data.job) throw new Error(data.error || 'Unable to start lip sync.')
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Connection lost. Check saved status before retrying.')
    } finally {
      submitting.current = false
      setBusy(false)
    }
  }

  return (
    <section className="voice-surface rounded-[26px] p-5 sm:p-7" aria-labelledby="lip-sync-title">
      <button type="button" onClick={onBack} className="mb-6 inline-flex min-h-11 items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> Back to visuals
      </button>
      <div className="mb-7 flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-lg">
          <div className="mb-2 flex items-center gap-2 text-sm text-primary"><AudioLines className="h-4 w-4" /> Image &amp; Video</div>
          <h2 id="lip-sync-title" className="text-2xl font-semibold tracking-tight">Give your portrait a voice.</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Pair a face with speech. We’ll bring them together in a lip-synced video.</p>
        </div>
        <span className="rounded-full bg-secondary px-3 py-2 text-xs font-medium">{credits} credits / clip</span>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[1fr_1.1fr] lg:gap-8">
        <fieldset disabled={busy || active || recovering} className="min-w-0 space-y-5 disabled:opacity-70">
          <div className="rounded-[20px] bg-secondary/60 p-4">
            <h3 className="mb-1 text-sm font-semibold">1. Choose a portrait</h3>
            <p id="lip-image-help" className="mb-3 text-xs leading-relaxed text-muted-foreground">One clear, front-facing face. JPG, PNG or WebP.</p>
            <div className={imageUrl ? 'grid grid-cols-[88px_minmax(0,1fr)] items-center gap-3' : ''}>
            {imageUrl && <img src={imageUrl} alt="Your selected portrait" className="h-28 w-[88px] rounded-xl bg-background object-cover object-top" />}
            <label className="relative flex min-h-14 cursor-pointer items-center gap-3 rounded-xl bg-background px-4 py-3 text-sm focus-within:outline-2 focus-within:outline-primary">
              <ImagePlus className="h-5 w-5 shrink-0 text-primary" />
              <span className="min-w-0 truncate">{image?.name || 'Upload a portrait'}</span>
              <input aria-label="Portrait image" aria-describedby="lip-image-help" type="file" accept="image/jpeg,image/png,image/webp"
                className="absolute inset-0 w-full cursor-pointer opacity-0" onChange={event => {
                  setImage(event.target.files?.[0] || null); requestId.current = null
                }} />
            </label>
            </div>
          </div>

          <div className="rounded-[20px] bg-secondary/60 p-4">
            <h3 className="mb-1 text-sm font-semibold">2. Add your voice</h3>
            <p id="lip-audio-help" className="mb-3 text-xs leading-relaxed text-muted-foreground">MP3 or WAV · 1–{LIP_SYNC_MAX_SECONDS} seconds · clean speech works best.</p>
            <label htmlFor="lip-audio-source" className="sr-only">Audio source</label>
            <select id="lip-audio-source" value={audioSource} onChange={event => void chooseStudioAudio(event.target.value)}
              className="mb-3 min-h-11 w-full rounded-xl bg-background px-3 text-sm">
              <option value="upload">Upload an audio clip</option>
              {availableAudio.map(item => <option key={item.id} value={item.id}>{item.voiceName} — {item.text.slice(0, 45)}</option>)}
            </select>
            {audioSource === 'upload' && <label className="relative flex min-h-14 cursor-pointer items-center gap-3 rounded-xl bg-background px-4 py-3 text-sm focus-within:outline-2 focus-within:outline-primary">
              <AudioLines className="h-5 w-5 shrink-0 text-primary" />
              <span className="min-w-0 truncate">{audio?.name || 'Choose audio'}</span>
              <input aria-label="Speech audio" aria-describedby="lip-audio-help" type="file" accept="audio/mpeg,audio/wav,audio/x-wav,.mp3,.wav"
                className="absolute inset-0 w-full cursor-pointer opacity-0" onChange={event => {
                  setAudio(event.target.files?.[0] || null); requestId.current = null
                }} />
            </label>}
            {!availableAudio.length && <p className="mt-3 text-xs leading-relaxed text-muted-foreground">Already made a voice here? Generate speech in Text to Speech, then come back to use it.</p>}
            {audioUrl && <audio aria-label="Selected speech preview" src={audioUrl} controls className="mt-3 h-10 w-full" />}
          </div>

          <p className="text-xs text-muted-foreground">Keep both files under 4 MB combined. Portrait input only; existing-video dubbing isn’t supported.</p>
          <label className="flex cursor-pointer items-start gap-3 text-xs leading-relaxed text-muted-foreground">
            <input type="checkbox" checked={consent} onChange={event => setConsent(event.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-primary" />
            I have permission to use this face and voice, and to send these files to fal for lip-sync generation.
          </label>
          <button type="button" onClick={() => void generate()} disabled={!image || !audio || !consent || busy || active || recovering}
            className="flex min-h-12 w-full items-center justify-between gap-3 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-40">
            <span>{busy ? 'Preparing your clip…' : `Generate lip sync · ${credits} credits`}</span>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowUpRight className="h-4 w-4" />}
          </button>
        </fieldset>

        <div className="min-w-0 space-y-4 lg:sticky lg:top-6">
          <div className="overflow-hidden rounded-[20px] bg-secondary/60">
            {job?.status === 'completed' && job.url ? <>
              <VideoPreviewPlayer src={job.url} poster={imageUrl} label="Your lip-sync video" resolutionLabel={null} />
              <div className="flex items-center justify-between gap-3 p-4">
                <p className="flex items-center gap-2 text-sm font-medium"><Check className="h-4 w-4 text-primary" /> Your video is ready</p>
                <button type="button" onClick={() => setDownloadOpen(true)} className="flex min-h-11 items-center gap-2 rounded-full bg-foreground px-4 text-xs font-semibold text-background"><Download className="h-4 w-4" /> Download</button>
              </div>
            </> : <div className="flex min-h-64 flex-col items-center justify-center gap-4 p-6 text-center sm:min-h-80">
              {job && ['submitting', 'queued', 'processing'].includes(job.status)
                ? <VoiceSignal label={job.status === 'processing' ? 'Syncing face and voice…' : 'Your video is in the queue…'} />
                : <><div className="flex h-16 w-16 items-center justify-center rounded-full bg-background text-primary"><Video className="h-6 w-6" /></div>
                  <p className="text-sm font-medium">{job?.status === 'failed' ? 'This clip couldn’t be generated' : job?.status === 'unknown' ? 'Your submission needs a check' : 'Your voice. A face. One video.'}</p>
                  <p className="max-w-xs text-xs leading-relaxed text-muted-foreground">{job?.status === 'failed' ? 'Your credits were returned. Adjust your files and try again.' : job?.status === 'unknown' ? 'Please contact support with the job ID below. Don’t start another clip.' : 'Upload a portrait and speech to see your lip-synced result here.'}</p>
                </>}
            </div>}
          </div>
          <div role="status" aria-live="polite" className="space-y-2 text-xs leading-relaxed text-muted-foreground">
            {recovering && !notice && <p>Checking for a saved job…</p>}
            {job && active && <p>{job.credits} credits reserved. You can leave and return; confirmed failures are refunded.</p>}
            {job?.error && <p>{job.error}</p>}
            {notice && <p>{notice}</p>}
            {job && <p className="break-all font-mono">Job {job.id}</p>}
          </div>
          {(active || recovering || notice) && <button type="button" onClick={() => setCheckVersion(value => value + 1)} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-secondary px-4 text-xs font-medium">
            <RefreshCw className="h-3.5 w-3.5" /> Check saved status
          </button>}
          {job?.status === 'completed' && <button type="button" onClick={() => { setJob(null); setNotice('') }} className="min-h-11 text-sm font-medium text-primary">Make another clip</button>}
        </div>
      </div>
      {job?.url && <VideoDownloadModal open={downloadOpen} onOpenChange={setDownloadOpen} videoUrl={job.url} videoName={`pictura-lip-sync-${job.id}`} />}
    </section>
  )
}
