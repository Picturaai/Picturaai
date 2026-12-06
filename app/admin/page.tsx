'use client'

import { FormEvent, useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  AudioLines,
  Loader2,
  Music,
  RefreshCw,
  RotateCcw,
  Trash2,
  Upload,
  X,
} from 'lucide-react'
import { PicturaLogo } from '@/components/pictura/pictura-logo'
import type { ShowcaseTrack } from '@/lib/showcase-tracks'

type Overview = {
  developers: number
  anonymousSessions: number
  openReports: number
  totalReports: number
  recentReports: Array<{
    id: number
    ticket_id: string
    type: string
    subject: string
    status: string
    assigned_to: string | null
    created_at: string
  }>
}

export default function AdminOverviewPage() {
  const router = useRouter()
  const [overview, setOverview] = useState<Overview | null>(null)
  const [tracks, setTracks] = useState<ShowcaseTrack[]>([])
  const [loadingTracks, setLoadingTracks] = useState(true)
  const [message, setMessage] = useState('')

  // Music manager form state (Upload new or Replace existing)
  const [editingTrack, setEditingTrack] = useState<ShowcaseTrack | null>(null)
  const [showSongForm, setShowSongForm] = useState(false)
  const [title, setTitle] = useState('')
  const [vibe, setVibe] = useState('')
  const [bpm, setBpm] = useState('112')
  const [durationLabel, setDurationLabel] = useState('0:30')
  const [prompt, setPrompt] = useState('')
  const [audioFile, setAudioFile] = useState<File | null>(null)
  const [coverFile, setCoverFile] = useState<File | null>(null)
  const [savingTrack, setSavingTrack] = useState(false)
  const [trackFeedback, setTrackFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)

  const audioInputRef = useRef<HTMLInputElement>(null)
  const coverInputRef = useRef<HTMLInputElement>(null)

  const loadTracks = useCallback(async () => {
    setLoadingTracks(true)
    try {
      const res = await fetch('/api/admin/showcase-tracks', { credentials: 'include' })
      if (res.ok) {
        const data = await res.json()
        setTracks(Array.isArray(data.tracks) ? data.tracks : [])
      }
    } catch {
      // ignore
    } finally {
      setLoadingTracks(false)
    }
  }, [])

  useEffect(() => {
    const load = async () => {
      const statusRes = await fetch('/api/admin/auth/status', { credentials: 'include' })
      const statusData = await statusRes.json().catch(() => ({}))
      if (!statusData.authenticated || statusData.role !== 'admin') {
        router.replace('/admin/login')
        return
      }

      loadTracks()

      const res = await fetch('/api/admin/overview', { credentials: 'include' })
      if (res.ok) {
        const data = await res.json()
        setOverview(data.overview)
      }
    }

    load().catch(() => setMessage('Failed to load dashboard'))
  }, [router, loadTracks])

  const logout = async () => {
    await fetch('/api/admin/auth/logout', { method: 'POST', credentials: 'include' })
    router.replace('/admin/login')
  }

  const openNewSongForm = () => {
    setEditingTrack(null)
    setTitle('')
    setVibe('')
    setBpm('112')
    setDurationLabel('0:30')
    setPrompt('')
    setAudioFile(null)
    setCoverFile(null)
    if (audioInputRef.current) audioInputRef.current.value = ''
    if (coverInputRef.current) coverInputRef.current.value = ''
    setTrackFeedback(null)
    setShowSongForm(true)
  }

  const openReplaceSongForm = (track: ShowcaseTrack) => {
    setEditingTrack(track)
    setTitle(track.title)
    setVibe(track.vibe)
    setBpm(String(track.bpm))
    setDurationLabel(track.durationLabel)
    setPrompt(track.prompt)
    setAudioFile(null)
    setCoverFile(null)
    if (audioInputRef.current) audioInputRef.current.value = ''
    if (coverInputRef.current) coverInputRef.current.value = ''
    setTrackFeedback(null)
    setShowSongForm(true)
  }

  const handleSubmitTrack = async (e: FormEvent) => {
    e.preventDefault()
    setTrackFeedback(null)

    if (!editingTrack && !audioFile) {
      setTrackFeedback({ type: 'err', text: 'Please select an audio file to upload.' })
      return
    }

    setSavingTrack(true)
    try {
      const formData = new FormData()
      if (editingTrack) formData.append('replaceId', editingTrack.id)
      formData.append('title', title.trim())
      formData.append('vibe', vibe.trim())
      formData.append('bpm', bpm.trim())
      formData.append('durationLabel', durationLabel.trim() || '0:30')
      formData.append('prompt', prompt.trim())
      if (audioFile) formData.append('audio', audioFile)
      if (coverFile) formData.append('cover', coverFile)

      const res = await fetch('/api/admin/showcase-tracks', {
        method: 'POST',
        headers: {
          'X-Requested-With': 'PicturaAdmin',
        },
        credentials: 'include',
        body: formData,
      })

      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setTrackFeedback({ type: 'err', text: data.error || 'Failed to save track.' })
        return
      }

      if (Array.isArray(data.tracks)) {
        setTracks(data.tracks)
      }
      setTrackFeedback({
        type: 'ok',
        text: editingTrack
          ? `Replaced "${title.trim()}" on the homepage showcase.`
          : `Added "${title.trim()}" to the homepage showcase.`,
      })
      setShowSongForm(false)
      setEditingTrack(null)
    } catch {
      setTrackFeedback({ type: 'err', text: 'Network error while uploading track.' })
    } finally {
      setSavingTrack(false)
    }
  }

  const handleDeleteTrack = async (id: string, trackTitle: string) => {
    setTrackFeedback(null)
    try {
      const res = await fetch(`/api/admin/showcase-tracks?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { 'X-Requested-With': 'PicturaAdmin' },
        credentials: 'include',
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setTrackFeedback({ type: 'err', text: data.error || 'Could not remove track.' })
        return
      }
      if (Array.isArray(data.tracks)) setTracks(data.tracks)
      setTrackFeedback({ type: 'ok', text: `Removed "${trackTitle}" from the homepage showcase.` })
    } catch {
      setTrackFeedback({ type: 'err', text: 'Network error while removing track.' })
    }
  }

  const handleResetDefaults = async () => {
    setTrackFeedback(null)
    try {
      const res = await fetch('/api/admin/showcase-tracks?reset=true', {
        method: 'DELETE',
        headers: { 'X-Requested-With': 'PicturaAdmin' },
        credentials: 'include',
      })
      const data = await res.json().catch(() => ({}))
      if (res.ok && Array.isArray(data.tracks)) {
        setTracks(data.tracks)
        setTrackFeedback({ type: 'ok', text: 'Restored default homepage showcase tracks.' })
      }
    } catch {
      setTrackFeedback({ type: 'err', text: 'Failed to reset tracks.' })
    }
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border bg-card">
        <div className="mx-auto w-full max-w-6xl px-4 py-3 sm:px-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <PicturaLogo size="sm" />
              <h1 className="text-base font-semibold leading-tight sm:text-lg">
                Admin Control Dashboard
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs sm:justify-end">
              <Link href="/" className="rounded-lg px-2.5 py-1.5 hover:bg-secondary">
                View Homepage
              </Link>
              <Link href="/admin/sessions" className="rounded-lg px-2.5 py-1.5 hover:bg-secondary">
                Anonymous users
              </Link>
              <Link href="/staff/dashboard" className="rounded-lg px-2.5 py-1.5 hover:bg-secondary">
                Staff dashboard
              </Link>
              <button
                type="button"
                onClick={logout}
                className="rounded-lg border border-border px-2.5 py-1.5 hover:bg-secondary"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6">
        {/* Metrics */}
        <div className="grid gap-3 grid-cols-2 xl:grid-cols-4">
          <Card title="Developers" value={overview?.developers ?? 0} />
          <Card title="Anonymous sessions" value={overview?.anonymousSessions ?? 0} />
          <Card title="Open reports" value={overview?.openReports ?? 0} />
          <Card title="Homepage songs" value={tracks.length} />
        </div>

        {/* Homepage Music Showcase Manager (PicturaSound Beta) */}
        <section
          aria-label="Homepage PicturaSound track manager"
          className="rounded-2xl border border-border bg-card p-5 space-y-5"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-border pb-4">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-primary/12 text-primary">
                <AudioLines className="h-5 w-5" />
              </span>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-semibold text-foreground">
                    Homepage Music Showcase
                  </h2>
                  <span className="rounded-md border border-primary/30 bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary">
                    Beta
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Upload new audio tracks or replace any song currently featured in the PicturaSound section on the homepage.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleResetDefaults}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border bg-background px-3.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset defaults</span>
              </button>
              <button
                type="button"
                onClick={openNewSongForm}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-foreground px-4 text-xs font-medium text-background transition-opacity hover:opacity-90"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>Upload new song</span>
              </button>
            </div>
          </div>

          {trackFeedback && (
            <div
              className={`rounded-xl border px-3.5 py-2.5 text-xs ${
                trackFeedback.type === 'ok'
                  ? 'border-primary/35 bg-[#F6EFE4] text-foreground'
                  : 'border-destructive/40 bg-destructive/10 text-destructive'
              }`}
            >
              {trackFeedback.text}
            </div>
          )}

          {/* Upload / Replace Form */}
          {showSongForm && (
            <form
              onSubmit={handleSubmitTrack}
              className="rounded-2xl border border-border bg-background p-4 sm:p-5 space-y-4"
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-foreground">
                    {editingTrack ? `Replace "${editingTrack.title}"` : 'Upload new showcase song'}
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    {editingTrack
                      ? 'Update metadata or upload a new audio file / cover image to replace this slot.'
                      : 'Upload an MP3/WAV/OGG/M4A audio file (max 15MB) and optional square cover art.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowSongForm(false)
                    setEditingTrack(null)
                  }}
                  aria-label="Close song editor"
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-secondary hover:text-foreground"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <label htmlFor="song-title" className="block text-xs font-medium text-foreground mb-1">
                    Song Title
                  </label>
                  <input
                    id="song-title"
                    type="text"
                    required
                    maxLength={80}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g., golden hour"
                    className="h-9 w-full rounded-xl border border-border bg-card px-3 text-sm text-foreground focus:border-primary focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="song-vibe" className="block text-xs font-medium text-foreground mb-1">
                    Genre / Vibe
                  </label>
                  <input
                    id="song-vibe"
                    type="text"
                    required
                    maxLength={40}
                    value={vibe}
                    onChange={(e) => setVibe(e.target.value)}
                    placeholder="e.g., Afrobeats"
                    className="h-9 w-full rounded-xl border border-border bg-card px-3 text-sm text-foreground focus:border-primary focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="song-bpm" className="block text-xs font-medium text-foreground mb-1">
                    BPM
                  </label>
                  <input
                    id="song-bpm"
                    type="number"
                    required
                    min={40}
                    max={220}
                    value={bpm}
                    onChange={(e) => setBpm(e.target.value)}
                    className="h-9 w-full rounded-xl border border-border bg-card px-3 text-sm text-foreground tabular-nums focus:border-primary focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="song-duration" className="block text-xs font-medium text-foreground mb-1">
                    Duration Label
                  </label>
                  <input
                    id="song-duration"
                    type="text"
                    maxLength={16}
                    value={durationLabel}
                    onChange={(e) => setDurationLabel(e.target.value)}
                    placeholder="0:30"
                    className="h-9 w-full rounded-xl border border-border bg-card px-3 text-sm text-foreground tabular-nums focus:border-primary focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="song-prompt" className="block text-xs font-medium text-foreground mb-1">
                  Prompt Description
                </label>
                <textarea
                  id="song-prompt"
                  required
                  rows={2}
                  maxLength={360}
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="Describe the vocals, instruments, tempo, and mood..."
                  className="w-full rounded-xl border border-border bg-card p-3 text-sm text-foreground focus:border-primary focus:outline-none"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="song-audio" className="block text-xs font-medium text-foreground mb-1">
                    Audio File {editingTrack ? '(Optional — leave blank to keep existing)' : '(Required)'}
                  </label>
                  <input
                    ref={audioInputRef}
                    id="song-audio"
                    type="file"
                    accept="audio/mpeg,audio/mp3,audio/wav,audio/ogg,audio/mp4,audio/webm,.mp3,.wav,.ogg,.m4a,.webm"
                    onChange={(e) => setAudioFile(e.target.files?.[0] ?? null)}
                    className="block w-full rounded-xl border border-border bg-card px-3 py-2 text-xs text-muted-foreground file:mr-3 file:rounded-lg file:border-0 file:bg-secondary file:px-3 file:py-1 file:text-xs file:font-medium file:text-foreground"
                  />
                </div>
                <div>
                  <label htmlFor="song-cover" className="block text-xs font-medium text-foreground mb-1">
                    Cover Artwork (Optional JPG/PNG/WebP)
                  </label>
                  <input
                    ref={coverInputRef}
                    id="song-cover"
                    type="file"
                    accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                    onChange={(e) => setCoverFile(e.target.files?.[0] ?? null)}
                    className="block w-full rounded-xl border border-border bg-card px-3 py-2 text-xs text-muted-foreground file:mr-3 file:rounded-lg file:border-0 file:bg-secondary file:px-3 file:py-1 file:text-xs file:font-medium file:text-foreground"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setShowSongForm(false)
                    setEditingTrack(null)
                  }}
                  className="h-9 rounded-xl border border-border bg-card px-4 text-xs font-medium text-foreground hover:bg-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingTrack}
                  className="inline-flex h-9 items-center gap-2 rounded-xl bg-primary px-5 text-xs font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-60"
                >
                  {savingTrack && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>{editingTrack ? 'Save replacement' : 'Publish to homepage'}</span>
                </button>
              </div>
            </form>
          )}

          {/* Live Track List */}
          {loadingTracks ? (
            <p className="py-8 text-center text-xs text-muted-foreground">Loading showcase tracks...</p>
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {tracks.map((track) => (
                <div
                  key={track.id}
                  className="flex flex-col gap-3 rounded-xl border border-border bg-background p-3.5"
                >
                  <div className="flex items-start gap-3">
                    <div className="relative h-14 w-14 flex-shrink-0 overflow-hidden rounded-lg border border-border bg-secondary">
                      <img
                        src={track.cover}
                        alt={track.title}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-foreground truncate">
                          {track.title}
                        </p>
                        <span className="font-mono text-[11px] text-muted-foreground tabular-nums flex-shrink-0">
                          {track.vibe} · {track.bpm} BPM
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground line-clamp-2">
                        {track.prompt}
                      </p>
                    </div>
                  </div>

                  <audio
                    controls
                    preload="none"
                    src={track.src}
                    className="h-8 w-full"
                  />

                  <div className="flex items-center justify-between gap-2 border-t border-border pt-2.5">
                    <span className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
                      <Music className="h-3 w-3 text-primary" />
                      <span>{track.isCustom ? 'Admin uploaded' : 'Default track'}</span>
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openReplaceSongForm(track)}
                        className="inline-flex items-center gap-1 rounded-lg border border-border bg-card px-2.5 py-1 text-xs font-medium text-foreground hover:bg-secondary"
                      >
                        <RefreshCw className="h-3 w-3" />
                        <span>Replace</span>
                      </button>
                      {tracks.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleDeleteTrack(track.id, track.title)}
                          aria-label={`Remove ${track.title}`}
                          className="inline-flex items-center justify-center rounded-lg border border-border bg-card p-1.5 text-muted-foreground hover:border-destructive/40 hover:text-destructive"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Recent Reports */}
        <section className="rounded-2xl border border-border bg-card p-5">
          <h2 className="mb-3 text-sm font-semibold sm:text-base">
            Recent complaints / feedback / bugs
          </h2>

          <div className="hidden overflow-x-auto sm:block">
            <table className="w-full min-w-[640px] text-xs">
              <thead>
                <tr className="text-left text-muted-foreground">
                  <th className="py-2">Ticket</th>
                  <th>Type</th>
                  <th>Subject</th>
                  <th>Status</th>
                  <th>Assigned</th>
                </tr>
              </thead>
              <tbody>
                {overview?.recentReports?.length ? (
                  overview.recentReports.map((r) => (
                    <tr key={r.id} className="border-t border-border align-top">
                      <td className="py-2 font-mono">{r.ticket_id}</td>
                      <td>{r.type}</td>
                      <td className="max-w-[320px] truncate">{r.subject}</td>
                      <td>{r.status}</td>
                      <td>{r.assigned_to || '-'}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5} className="py-4 text-muted-foreground">
                      No recent reports.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="space-y-2 sm:hidden">
            {overview?.recentReports?.length ? (
              overview.recentReports.map((r) => (
                <article key={r.id} className="rounded-lg border border-border bg-background p-3 text-xs">
                  <p className="font-mono text-[11px]">{r.ticket_id}</p>
                  <p className="mt-1 font-medium">{r.subject}</p>
                  <p className="mt-1 text-muted-foreground">
                    {r.type} · {r.status} · {r.assigned_to || 'unassigned'}
                  </p>
                </article>
              ))
            ) : (
              <p className="text-xs text-muted-foreground">No recent reports.</p>
            )}
          </div>
        </section>

        {message ? <p className="text-xs text-muted-foreground">{message}</p> : null}
      </main>
    </div>
  )
}

function Card({ title, value }: { title: string; value: number }) {
  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <p className="text-xs text-muted-foreground">{title}</p>
      <p className="mt-1 text-2xl font-semibold tabular-nums">{value}</p>
    </div>
  )
}
