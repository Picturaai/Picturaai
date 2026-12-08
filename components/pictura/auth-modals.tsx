'use client'

import React, { useState, useEffect } from 'react'
import Link from 'next/link'
import {
  X,
  Mail,
  ChevronLeft,
  Eye,
  EyeOff,
  Loader2,
  Play,
  Mic,
  AudioLines,
  Captions,
  Languages,
} from 'lucide-react'
import { toast } from 'sonner'
import { PicturaLogo } from './pictura-logo'
import { SmartCaptcha } from './smart-captcha'
import { GitHubIcon } from './github-star-button'

export interface ModalDeveloper {
  id: string
  name: string
  email: string
  credits?: number
  currency?: string
}

interface AuthModalProps {
  open: boolean
  onClose: () => void
  onAuthenticated?: (developer: ModalDeveloper) => void
  initialStep?: 'landing' | 'email'
  subtitle?: string
}

const CAROUSEL_SLIDES = [
  {
    id: 'clone',
    originalImg: '/images/voice/voice_portrait_east_asian_woman_1796638253064.jpg',
    cloneImg: '/images/voice/voice_portrait_black_man_1796638252438.jpg',
    topLabel: 'clone',
    leftLabel: 'original',
    icon: Mic,
  },
  {
    id: 'tts',
    originalImg: '/images/voice/voice_portrait_latina_woman_1796638254739.jpg',
    cloneImg: '/images/voice/voice_portrait_south_asian_man_1796638253888.jpg',
    topLabel: 's3 pro',
    leftLabel: 'script',
    icon: AudioLines,
  },
  {
    id: 'multilingual',
    originalImg: '/images/voice/voice_portrait_mena_creator_1796638255797.jpg',
    cloneImg: '/images/voice/voice_portrait_elder_woman_1796638255059.jpg',
    topLabel: '30+ langs',
    leftLabel: 'native',
    icon: Languages,
  },
  {
    id: 'stt',
    originalImg: '/images/voice/voice_portrait_south_asian_man_1796638253888.jpg',
    cloneImg: '/images/voice/voice_portrait_latina_woman_1796638254739.jpg',
    topLabel: 'captions',
    leftLabel: 'studio',
    icon: Captions,
  },
]

export function AuthModal({
  open,
  onClose,
  onAuthenticated,
  initialStep = 'landing',
  subtitle = 'Log in to enjoy unlimited voice',
}: AuthModalProps) {
  const [step, setStep] = useState<'landing' | 'email'>(initialStep)
  const [slideIdx, setSlideIdx] = useState(1)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [captchaToken, setCaptchaToken] = useState<string | null>(null)
  const [captchaKey, setCaptchaKey] = useState(0)
  const [loading, setLoading] = useState(false)
  const [oauthLoading, setOauthLoading] = useState<'google' | 'github' | 'apple' | null>(null)

  const handleOAuth = async (provider: 'google' | 'github' | 'apple') => {
    setOauthLoading(provider)
    try {
      const res = await fetch('/api/developers/auth/providers', { cache: 'no-store' })
      const data = await res.json().catch(() => ({}))
      if (res.ok && data?.[provider]) {
        const currentPath = typeof window !== 'undefined' ? window.location.pathname : '/voice'
        window.location.href = `/api/developers/auth/${provider}?action=login&redirect=${encodeURIComponent(currentPath)}`
        return
      }
      const label = provider === 'google' ? 'Google' : provider === 'github' ? 'GitHub' : 'Apple'
      toast.info(`${label} sign-in isn't enabled on this server yet — continue with Email below.`)
      setStep('email')
    } catch {
      toast.error('Unable to reach authentication service. Please sign in with Email.')
      setStep('email')
    } finally {
      setOauthLoading(null)
    }
  }

  useEffect(() => {
    if (open) {
      setStep(initialStep)
      setCaptchaToken(null)
    }
  }, [open, initialStep])

  useEffect(() => {
    if (!open) return
    const timer = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % CAROUSEL_SLIDES.length)
    }, 4500)
    return () => clearInterval(timer)
  }, [open])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  const slide = CAROUSEL_SLIDES[slideIdx]
  const SlideIcon = slide.icon

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email.trim() || !password) {
      toast.error('Please enter both your email address and password.')
      return
    }
    if (!captchaToken) {
      toast.error('Please complete the verification check first.')
      return
    }

    setLoading(true)
    try {
      const res = await fetch('/api/developers/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          email: email.trim(),
          password,
          captchaToken,
        }),
      })
      const data = await res.json().catch(() => ({}))

      if (res.ok && data.success) {
        if (data.token) {
          localStorage.setItem('pictura_session', data.token)
        }
        if (data.developer) {
          localStorage.setItem('pictura_developer', JSON.stringify(data.developer))
          onAuthenticated?.(data.developer)
        }
        toast.success('Welcome back to Pictura!')
        onClose()
        return
      }

      toast.error(data.error || 'Invalid email or password.')
      setCaptchaToken(null)
      setCaptchaKey((prev) => prev + 1)
    } catch {
      toast.error('Something went wrong. Please try again.')
      setCaptchaToken(null)
      setCaptchaKey((prev) => prev + 1)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={step === 'landing' ? 'Unlock the Full Potential' : 'Log in to Pictura'}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-foreground/45 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="relative w-full max-w-[420px] max-h-[92dvh] overflow-y-auto rounded-[28px] border border-border bg-card">
        {/* Top Visual Stage — Full on Landing, Compact on Email Step */}
        <div
          className={`relative m-2.5 rounded-[22px] border border-border/70 bg-secondary/75 overflow-hidden transition-all ${
            step === 'landing' ? 'px-5 pt-4 pb-5' : 'px-4 py-3'
          }`}
        >
          {/* Subtle dotted pattern canvas */}
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full opacity-35"
          >
            <defs>
              <pattern id="auth-modal-dots" width="16" height="16" patternUnits="userSpaceOnUse">
                <circle cx="2" cy="2" r="1" fill="#B79E88" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#auth-modal-dots)" />
          </svg>

          <div className="relative z-10 flex items-center justify-between">
            <PicturaLogo size="sm" />

            {step === 'email' && (
              <div className="flex flex-col items-center gap-1.5">
                <div className="relative flex items-center justify-center h-11 w-16">
                  <img
                    src={slide.originalImg}
                    alt="Original speaker"
                    referrerPolicy="no-referrer"
                    className="h-7 w-7 rounded-full object-cover object-top border border-card -mr-2 relative z-10"
                  />
                  <div className="h-10 w-10 rounded-full bg-[#DFC5AA] border border-card flex items-center justify-center">
                    <span className="flex h-4 w-4 items-center justify-center rounded-full bg-card text-foreground">
                      <Play className="h-2.5 w-2.5 fill-current ml-0.5" />
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  {CAROUSEL_SLIDES.map((s, idx) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setSlideIdx(idx)}
                      aria-label={`Slide ${idx + 1}`}
                      className={`rounded-full transition-all ${
                        idx === slideIdx
                          ? 'h-2.5 w-1 bg-foreground'
                          : 'h-1.5 w-1.5 bg-muted-foreground/40'
                      }`}
                    />
                  ))}
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Close sign in popup"
              className="flex h-8 w-8 items-center justify-center rounded-full text-foreground/80 hover:bg-card/80 transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Full Showcase Artwork on Step 1 */}
          {step === 'landing' && (
            <div className="relative z-10 mt-2 flex flex-col items-center">
              <div className="relative h-44 w-56 flex items-center justify-center">
                {/* Decorative loop stroke */}
                <svg
                  viewBox="0 0 220 176"
                  fill="none"
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 h-full w-full"
                >
                  <path
                    d="M52 72 C32 40, 74 16, 102 42 C112 52, 100 68, 86 64"
                    stroke="#D6C2AE"
                    strokeWidth="6"
                    strokeLinecap="round"
                  />
                </svg>

                {/* Original circular portrait */}
                <div className="absolute left-3 top-14 flex flex-col items-center">
                  <span className="mb-1 -rotate-12 text-[10px] font-medium text-foreground/80">
                    {slide.leftLabel}
                  </span>
                  <img
                    src={slide.originalImg}
                    alt="Original voice portrait"
                    referrerPolicy="no-referrer"
                    className="h-16 w-16 rounded-full object-cover object-top border-2 border-card"
                  />
                </div>

                {/* Main Cloned Studio Circle with Play */}
                <div className="absolute right-4 top-2 flex flex-col items-center">
                  <span className="self-end mr-1 rotate-12 text-[10px] font-medium text-foreground/80">
                    {slide.topLabel}
                  </span>
                  <div className="relative h-28 w-28 rounded-full overflow-hidden border-2 border-card bg-[#DFC5AA] flex items-center justify-center">
                    <img
                      src={slide.cloneImg}
                      alt="Studio voice portrait"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover object-top opacity-85"
                    />
                    <span className="absolute flex h-9 w-9 items-center justify-center rounded-full bg-card text-foreground border border-border">
                      <Play className="h-3.5 w-3.5 fill-current ml-0.5" />
                    </span>
                  </div>
                </div>

                {/* Bottom Mic / Capability Circle */}
                <div className="absolute bottom-1 left-1/2 -translate-x-1/2 flex h-12 w-12 items-center justify-center rounded-full bg-card border border-border text-foreground">
                  <SlideIcon className="h-4 w-4 text-primary" />
                </div>
              </div>

              {/* 4-dot vertical pill indicator */}
              <div className="mt-2 flex items-center gap-1.5">
                {CAROUSEL_SLIDES.map((s, idx) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSlideIdx(idx)}
                    aria-label={`Show highlight ${idx + 1}`}
                    className={`rounded-full transition-all ${
                      idx === slideIdx
                        ? 'h-3.5 w-1 bg-foreground'
                        : 'h-1.5 w-1.5 bg-muted-foreground/40 hover:bg-muted-foreground'
                    }`}
                  />
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Modal Body */}
        <div className="px-6 pt-3 pb-6">
          {step === 'landing' ? (
            <div className="space-y-4">
              <div className="text-center space-y-1">
                <h2 className="text-[22px] font-semibold tracking-tight text-foreground">
                  Unlock the Full Potential
                </h2>
                <p className="text-sm text-muted-foreground">{subtitle}</p>
              </div>

              {/* Primary Social Row: Responsive full-width Google on mobile, inline with circular GitHub & Apple on sm+ */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => handleOAuth('google')}
                  disabled={oauthLoading !== null}
                  className="w-full sm:flex-1 h-12 px-5 rounded-full bg-foreground text-background text-sm font-medium hover:opacity-90 transition-opacity flex items-center justify-center gap-2.5 whitespace-nowrap cursor-pointer disabled:opacity-60"
                >
                  {oauthLoading === 'google' ? (
                    <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
                  ) : (
                    <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                        fill="#4285F4"
                      />
                      <path
                        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                        fill="#34A853"
                      />
                      <path
                        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                        fill="#FBBC05"
                      />
                      <path
                        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                        fill="#EA4335"
                      />
                    </svg>
                  )}
                  <span>Continue with Google</span>
                </button>

                <div className="grid grid-cols-2 sm:flex items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleOAuth('github')}
                    disabled={oauthLoading !== null}
                    aria-label="Log in with GitHub"
                    className="flex h-11 sm:h-12 w-full sm:w-12 shrink-0 items-center justify-center gap-2 rounded-full bg-secondary border border-border text-foreground text-xs font-medium hover:bg-secondary/80 transition-colors cursor-pointer disabled:opacity-60"
                  >
                    {oauthLoading === 'github' ? (
                      <Loader2 className="h-4 w-4 animate-spin shrink-0" />
                    ) : (
                      <GitHubIcon className="h-4 w-4 sm:h-5 sm:w-5 shrink-0" />
                    )}
                    <span className="sm:hidden">GitHub</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleOAuth('apple')}
                    disabled={oauthLoading !== null}
                    aria-label="Log in with Apple"
                    className="flex h-11 sm:h-12 w-full sm:w-12 shrink-0 items-center justify-center gap-2 rounded-full bg-secondary border border-border text-foreground text-xs font-medium hover:bg-secondary/80 transition-colors cursor-pointer disabled:opacity-60"
                  >
                    {oauthLoading === 'apple' ? (
                      <Loader2 className="h-4 w-4 animate-spin shrink-0" />
                    ) : (
                      <svg className="h-4 w-4 sm:h-5 sm:w-5 shrink-0 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z" />
                      </svg>
                    )}
                    <span className="sm:hidden">Apple</span>
                  </button>
                </div>
              </div>

              {/* Divider */}
              <div className="relative py-0.5">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-border" />
                </div>
                <div className="relative flex justify-center text-xs">
                  <span className="bg-card px-3 text-muted-foreground">or</span>
                </div>
              </div>

              {/* Log in with Email Pill */}
              <button
                type="button"
                onClick={() => setStep('email')}
                className="w-full h-12 rounded-full bg-secondary border border-border text-foreground text-sm font-medium hover:bg-secondary/80 transition-colors flex items-center justify-center gap-2.5"
              >
                <Mail className="h-4 w-4 text-foreground" />
                <span>Log in with Email</span>
              </button>

              {/* Sign up link */}
              <p className="text-center text-sm text-muted-foreground pt-1">
                Don&apos;t have an account?{' '}
                <Link
                  href="/developers/signup"
                  onClick={onClose}
                  className="font-semibold text-foreground hover:text-primary transition-colors"
                >
                  Sign up
                </Link>
              </p>

              {/* Legal Footer */}
              <p className="text-center text-[11px] leading-relaxed text-muted-foreground">
                By continuing, you agree to our{' '}
                <Link href="/legal" onClick={onClose} className="underline hover:text-foreground">
                  Terms of Service
                </Link>{' '}
                and{' '}
                <Link href="/legal" onClick={onClose} className="underline hover:text-foreground">
                  Privacy Policy
                </Link>
              </p>
            </div>
          ) : (
            <form onSubmit={handleEmailLogin} className="space-y-4">
              {/* Back button */}
              <div>
                <button
                  type="button"
                  onClick={() => setStep('landing')}
                  aria-label="Back to sign in options"
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-secondary border border-border text-foreground hover:bg-secondary/80 transition-colors"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
              </div>

              <h2 className="text-center text-2xl font-semibold tracking-tight text-foreground">
                Log in
              </h2>

              <div className="space-y-3">
                <div>
                  <label htmlFor="modal-login-email" className="sr-only">
                    Email Address
                  </label>
                  <input
                    id="modal-login-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Email Address"
                    className="w-full h-12 px-5 rounded-full bg-background border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary transition-colors"
                  />
                </div>

                <div className="relative">
                  <label htmlFor="modal-login-password" className="sr-only">
                    Password
                  </label>
                  <input
                    id="modal-login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Password"
                    className="w-full h-12 pl-5 pr-12 rounded-full bg-background border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>

                <div className="flex justify-end">
                  <Link
                    href="/developers/login"
                    onClick={onClose}
                    className="text-xs text-muted-foreground hover:text-foreground transition-colors"
                  >
                    Forgot password
                  </Link>
                </div>

                <div className="pt-0.5">
                  <SmartCaptcha
                    key={captchaKey}
                    onVerify={(token) => setCaptchaToken(token)}
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading || !captchaToken}
                className="w-full h-12 rounded-full bg-foreground text-background text-sm font-semibold hover:opacity-90 transition-opacity disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Logging in...
                  </>
                ) : (
                  'Log in'
                )}
              </button>

              <p className="text-center text-sm text-muted-foreground">
                Don&apos;t have an account?{' '}
                <Link
                  href="/developers/signup"
                  onClick={onClose}
                  className="font-semibold text-foreground hover:text-primary transition-colors"
                >
                  Sign up
                </Link>
              </p>

              <p className="text-center text-[11px] leading-relaxed text-muted-foreground">
                By continuing, you agree to our{' '}
                <Link href="/legal" onClick={onClose} className="underline hover:text-foreground">
                  Terms of Service
                </Link>{' '}
                and{' '}
                <Link href="/legal" onClick={onClose} className="underline hover:text-foreground">
                  Privacy Policy
                </Link>
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}

interface LogoutModalProps {
  open: boolean
  onCancel: () => void
  onConfirm: () => void
  loading?: boolean
}

export function LogoutModal({ open, onCancel, onConfirm, loading = false }: LogoutModalProps) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onCancel])

  if (!open) return null

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Confirm logout"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-foreground/45 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget && !loading) onCancel()
      }}
    >
      <div className="w-full max-w-[360px] rounded-[24px] border border-border bg-card p-6 space-y-5">
        <div className="flex items-start justify-between gap-4">
          <h2 className="text-lg font-semibold tracking-tight text-foreground">Logout</h2>
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            aria-label="Close logout dialog"
            className="flex h-7 w-7 items-center justify-center rounded-full text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="text-sm text-muted-foreground">
          Are you sure you want to log out?
        </p>

        <div className="flex items-center justify-end gap-2.5 pt-1">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="h-10 rounded-full bg-secondary border border-border px-5 text-sm font-medium text-foreground hover:bg-secondary/80 transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className="h-10 rounded-full bg-[#D94F3D] px-5 text-sm font-semibold text-white hover:opacity-90 transition-opacity disabled:opacity-50 inline-flex items-center gap-1.5"
          >
            {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            Confirm
          </button>
        </div>
      </div>
    </div>
  )
}

interface AuthGatePanelProps {
  onAuthenticated?: (developer: ModalDeveloper) => void
  subtitle?: string
}

const STUDIO_GATE_SLIDES = [
  {
    id: 'audiobooks',
    originalImg: '/images/african/tunde.jpg',
    cloneImg: '/images/african/zainab.jpg',
    topLabel: 's3 pro',
    leftLabel: 'narrator',
    title: 'Multi-Speaker African Audiobooks',
    desc: 'Direct studio stories with expressive pacing tags, live Fish Audio neural speech, and chapter mastering.',
    icon: AudioLines,
  },
  {
    id: 'clone',
    originalImg: '/images/african/amina.jpg',
    cloneImg: '/images/african/tunde.jpg',
    topLabel: 'clone',
    leftLabel: '10s clip',
    title: 'Instant Voice Cloning',
    desc: 'Record or upload a short vocal sample to create a private custom voice for narration and podcasts.',
    icon: Mic,
  },
  {
    id: 'multilingual',
    originalImg: '/images/african/zainab.jpg',
    cloneImg: '/images/african/amina.jpg',
    topLabel: '30+ langs',
    leftLabel: 'native',
    title: 'Global & African Voices',
    desc: 'Switch accents, emotion cues, and studio speed controls seamlessly across your workspace.',
    icon: Languages,
  },
  {
    id: 'stt',
    originalImg: '/images/african/lagos-runner.jpg',
    cloneImg: '/images/african/zainab.jpg',
    topLabel: 'studio',
    leftLabel: 'visuals',
    title: 'Unified Voice, Image & Video',
    desc: 'Keep African avatars consistent across image, video, lip sync, and studio narration.',
    icon: Captions,
  },
]

export function AuthGatePanel({
  onAuthenticated,
  subtitle = 'Log in to access Pictura Voice Studio, Audiobooks, and Image & Video',
}: AuthGatePanelProps) {
  const [step, setStep] = useState<'landing' | 'email'>('landing')
  const [slideIdx, setSlideIdx] = useState(0)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [captchaToken, setCaptchaToken] = useState<string | null>(null)
  const [captchaKey, setCaptchaKey] = useState(0)
  const [loading, setLoading] = useState(false)
  const [oauthLoading, setOauthLoading] = useState<'google' | 'github' | 'apple' | null>(null)

  const handleOAuth = async (provider: 'google' | 'github' | 'apple') => {
    setOauthLoading(provider)
    try {
      const res = await fetch('/api/developers/auth/providers', { cache: 'no-store' })
      const data = await res.json().catch(() => ({}))
      if (res.ok && data?.[provider]) {
        const currentPath = typeof window !== 'undefined' ? window.location.pathname : '/voice'
        window.location.href = `/api/developers/auth/${provider}?action=login&redirect=${encodeURIComponent(currentPath)}`
        return
      }
      const label = provider === 'google' ? 'Google' : provider === 'github' ? 'GitHub' : 'Apple'
      toast.info(`${label} sign-in isn't enabled on this server yet — continue with Email below.`)
      setStep('email')
    } catch {
      toast.error('Unable to reach authentication service. Please sign in with Email.')
      setStep('email')
    } finally {
      setOauthLoading(null)
    }
  }

  useEffect(() => {
    const timer = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % STUDIO_GATE_SLIDES.length)
    }, 4500)
    return () => clearInterval(timer)
  }, [])

  const slide = STUDIO_GATE_SLIDES[slideIdx]
  const SlideIcon = slide.icon

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email.trim() || !password) {
      toast.error('Please enter both your email address and password.')
      return
    }
    if (!captchaToken) {
      toast.error('Please complete the verification check first.')
      return
    }

    setLoading(true)
    try {
      const res = await fetch('/api/developers/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          email: email.trim(),
          password,
          captchaToken,
        }),
      })
      const data = await res.json().catch(() => ({}))

      if (res.ok && data.success) {
        if (data.token) {
          localStorage.setItem('pictura_session', data.token)
        }
        if (data.developer) {
          localStorage.setItem('pictura_developer', JSON.stringify(data.developer))
          onAuthenticated?.(data.developer)
        }
        toast.success('Welcome back to Pictura!')
        return
      }

      toast.error(data.error || 'Invalid email or password.')
      setCaptchaToken(null)
      setCaptchaKey((prev) => prev + 1)
    } catch {
      toast.error('Something went wrong. Please try again.')
      setCaptchaToken(null)
      setCaptchaKey((prev) => prev + 1)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="w-full max-w-5xl mx-auto rounded-[28px] border border-border bg-card overflow-hidden shadow-sm">
      <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
        {/* Left / Top Visual Showcase Stage — Matches AuthModal warm sand dotted artwork */}
        <div className="lg:col-span-6 relative m-3 rounded-[22px] border border-border/70 bg-secondary/75 overflow-hidden px-6 py-7 sm:px-8 sm:py-9 flex flex-col justify-between gap-6">
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full opacity-35"
          >
            <defs>
              <pattern id="auth-gate-dots" width="16" height="16" patternUnits="userSpaceOnUse">
                <circle cx="2" cy="2" r="1" fill="#B79E88" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#auth-gate-dots)" />
          </svg>

          <div className="relative z-10 flex items-center justify-between gap-2">
            <span className="text-xs font-semibold tracking-tight text-foreground">
              Pictura Voice Studio
            </span>
            <span className="rounded-full border border-border bg-card/90 px-3 py-1 text-[11px] font-semibold text-primary whitespace-nowrap">
              S3 Pro
            </span>
          </div>

          <div className="relative z-10 flex flex-col items-center text-center py-2">
            <div className="relative h-48 w-64 flex items-center justify-center">
              <svg
                viewBox="0 0 220 176"
                fill="none"
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 h-full w-full"
              >
                <path
                  d="M52 72 C32 40, 74 16, 102 42 C112 52, 100 68, 86 64"
                  stroke="#D6C2AE"
                  strokeWidth="6"
                  strokeLinecap="round"
                />
              </svg>

              <div className="absolute left-3 top-14 flex flex-col items-center">
                <span className="mb-1 -rotate-12 text-[10px] font-medium text-foreground/80">
                  {slide.leftLabel}
                </span>
                <img
                  src={slide.originalImg}
                  alt="Original studio voice portrait"
                  referrerPolicy="no-referrer"
                  className="h-16 w-16 rounded-full object-cover object-top border-2 border-card shadow-xs"
                />
              </div>

              <div className="absolute right-4 top-2 flex flex-col items-center">
                <span className="self-end mr-1 rotate-12 text-[10px] font-medium text-foreground/80">
                  {slide.topLabel}
                </span>
                <div className="relative h-28 w-28 rounded-full overflow-hidden border-2 border-card bg-[#DFC5AA] flex items-center justify-center shadow-sm">
                  <img
                    src={slide.cloneImg}
                    alt="Studio voice portrait"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover object-top opacity-90"
                  />
                  <span className="absolute flex h-9 w-9 items-center justify-center rounded-full bg-card text-foreground border border-border">
                    <Play className="h-3.5 w-3.5 fill-current ml-0.5" />
                  </span>
                </div>
              </div>

              <div className="absolute bottom-1 left-1/2 -translate-x-1/2 flex h-12 w-12 items-center justify-center rounded-full bg-card border border-border text-foreground shadow-xs">
                <SlideIcon className="h-4 w-4 text-primary" />
              </div>
            </div>

            <div className="mt-4 max-w-sm space-y-1.5">
              <p className="text-base font-semibold tracking-tight text-foreground">{slide.title}</p>
              <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">{slide.desc}</p>
            </div>

            <div className="mt-4 flex items-center gap-1.5">
              {STUDIO_GATE_SLIDES.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSlideIdx(idx)}
                  aria-label={`Show studio preview ${idx + 1}`}
                  className={`rounded-full transition-all ${
                    idx === slideIdx
                      ? 'h-3.5 w-1 bg-foreground'
                      : 'h-1.5 w-1.5 bg-muted-foreground/40 hover:bg-muted-foreground'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Right / Bottom Auth Form — Identical to AuthModal Sign-In & Sign-Up Flow */}
        <div className="lg:col-span-6 px-6 py-7 sm:px-10 sm:py-10 flex flex-col justify-center">
          {step === 'landing' ? (
            <div className="w-full max-w-md mx-auto space-y-5">
              <div className="text-center lg:text-left space-y-1.5">
                <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
                  Unlock the Full Potential
                </h1>
                <p className="text-sm text-muted-foreground leading-relaxed">{subtitle}</p>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => handleOAuth('google')}
                  disabled={oauthLoading !== null}
                  className="w-full sm:flex-1 h-12 px-5 rounded-full bg-foreground text-background text-sm font-medium hover:opacity-90 transition-opacity flex items-center justify-center gap-2.5 whitespace-nowrap cursor-pointer disabled:opacity-60"
                >
                  {oauthLoading === 'google' ? (
                    <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
                  ) : (
                    <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                        fill="#4285F4"
                      />
                      <path
                        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                        fill="#34A853"
                      />
                      <path
                        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                        fill="#FBBC05"
                      />
                      <path
                        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                        fill="#EA4335"
                      />
                    </svg>
                  )}
                  <span>Continue with Google</span>
                </button>

                <div className="grid grid-cols-2 sm:flex items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleOAuth('github')}
                    disabled={oauthLoading !== null}
                    aria-label="Log in with GitHub"
                    className="flex h-11 sm:h-12 w-full sm:w-12 shrink-0 items-center justify-center gap-2 rounded-full bg-secondary border border-border text-foreground text-xs font-medium hover:bg-secondary/80 transition-colors cursor-pointer disabled:opacity-60"
                  >
                    {oauthLoading === 'github' ? (
                      <Loader2 className="h-4 w-4 animate-spin shrink-0" />
                    ) : (
                      <GitHubIcon className="h-4 w-4 sm:h-5 sm:w-5 shrink-0" />
                    )}
                    <span className="sm:hidden">GitHub</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleOAuth('apple')}
                    disabled={oauthLoading !== null}
                    aria-label="Log in with Apple"
                    className="flex h-11 sm:h-12 w-full sm:w-12 shrink-0 items-center justify-center gap-2 rounded-full bg-secondary border border-border text-foreground text-xs font-medium hover:bg-secondary/80 transition-colors cursor-pointer disabled:opacity-60"
                  >
                    {oauthLoading === 'apple' ? (
                      <Loader2 className="h-4 w-4 animate-spin shrink-0" />
                    ) : (
                      <svg className="h-4 w-4 sm:h-5 sm:w-5 shrink-0 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z" />
                      </svg>
                    )}
                    <span className="sm:hidden">Apple</span>
                  </button>
                </div>
              </div>

              <div className="relative py-0.5">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-border" />
                </div>
                <div className="relative flex justify-center text-xs">
                  <span className="bg-card px-3 text-muted-foreground">or</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setStep('email')}
                className="w-full h-12 rounded-full bg-secondary border border-border text-foreground text-sm font-medium hover:bg-secondary/80 transition-colors flex items-center justify-center gap-2.5"
              >
                <Mail className="h-4 w-4 text-foreground" />
                <span>Log in with Email</span>
              </button>

              <p className="text-center text-sm text-muted-foreground pt-1">
                Don&apos;t have an account?{' '}
                <Link
                  href="/developers/signup"
                  prefetch={false}
                  className="font-semibold text-foreground hover:text-primary transition-colors"
                >
                  Sign up
                </Link>
              </p>

              <p className="text-center text-[11px] leading-relaxed text-muted-foreground">
                By continuing, you agree to our{' '}
                <Link href="/legal" prefetch={false} className="underline hover:text-foreground">
                  Terms of Service
                </Link>{' '}
                and{' '}
                <Link href="/legal" prefetch={false} className="underline hover:text-foreground">
                  Privacy Policy
                </Link>
              </p>
            </div>
          ) : (
            <form onSubmit={handleEmailLogin} className="w-full max-w-md mx-auto space-y-4">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setStep('landing')}
                  aria-label="Back to sign in options"
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-secondary border border-border text-foreground hover:bg-secondary/80 transition-colors"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <h1 className="text-2xl font-semibold tracking-tight text-foreground">Log in</h1>
              </div>

              <div className="space-y-3">
                <div>
                  <label htmlFor="gate-login-email" className="sr-only">
                    Email Address
                  </label>
                  <input
                    id="gate-login-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Email Address"
                    className="w-full h-12 px-5 rounded-full bg-background border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary transition-colors"
                  />
                </div>

                <div className="relative">
                  <label htmlFor="gate-login-password" className="sr-only">
                    Password
                  </label>
                  <input
                    id="gate-login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Password"
                    className="w-full h-12 pl-5 pr-12 rounded-full bg-background border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>

                <div className="flex justify-end">
                  <Link
                    href="/developers/login"
                    prefetch={false}
                    className="text-xs text-muted-foreground hover:text-foreground transition-colors"
                  >
                    Forgot password
                  </Link>
                </div>

                <div className="pt-0.5">
                  <SmartCaptcha
                    key={captchaKey}
                    onVerify={(token) => setCaptchaToken(token)}
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading || !captchaToken}
                className="w-full h-12 rounded-full bg-foreground text-background text-sm font-semibold hover:opacity-90 transition-opacity disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Logging in...
                  </>
                ) : (
                  'Log in'
                )}
              </button>

              <p className="text-center text-sm text-muted-foreground">
                Don&apos;t have an account?{' '}
                <Link
                  href="/developers/signup"
                  prefetch={false}
                  className="font-semibold text-foreground hover:text-primary transition-colors"
                >
                  Sign up
                </Link>
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}

