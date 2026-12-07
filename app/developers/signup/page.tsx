'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import Link from 'next/link'
import {
  Loader2,
  CheckCircle2,
  Copy,
  Check,
  ChevronDown,
  AlertCircle,
  Globe,
  Home,
  ArrowLeft,
  Eye,
  EyeOff,
} from 'lucide-react'
import { toast } from 'sonner'
import { PicturaLogo } from '@/components/pictura/pictura-logo'
import { SmartCaptcha } from '@/components/pictura/smart-captcha'
import { GitHubIcon } from '@/components/pictura/github-star-button'
import {
  AUTH_LANGUAGES,
  SIGNUP_TRANSLATIONS,
  type AuthLanguageCode,
} from '@/lib/signup-i18n'

const COUNTRIES = [
  { code: 'NG', name: 'Nigeria', currency: 'NGN', dialCode: '+234', flag: '🇳🇬' },
  { code: 'US', name: 'United States', currency: 'USD', dialCode: '+1', flag: '🇺🇸' },
  { code: 'GB', name: 'United Kingdom', currency: 'GBP', dialCode: '+44', flag: '🇬🇧' },
  { code: 'CA', name: 'Canada', currency: 'CAD', dialCode: '+1', flag: '🇨🇦' },
  { code: 'AU', name: 'Australia', currency: 'AUD', dialCode: '+61', flag: '🇦🇺' },
  { code: 'ZA', name: 'South Africa', currency: 'ZAR', dialCode: '+27', flag: '🇿🇦' },
  { code: 'KE', name: 'Kenya', currency: 'KES', dialCode: '+254', flag: '🇰🇪' },
  { code: 'GH', name: 'Ghana', currency: 'GHS', dialCode: '+233', flag: '🇬🇭' },
  { code: 'IN', name: 'India', currency: 'INR', dialCode: '+91', flag: '🇮🇳' },
  { code: 'DE', name: 'Germany', currency: 'EUR', dialCode: '+49', flag: '🇩🇪' },
  { code: 'FR', name: 'France', currency: 'EUR', dialCode: '+33', flag: '🇫🇷' },
  { code: 'JP', name: 'Japan', currency: 'JPY', dialCode: '+81', flag: '🇯🇵' },
  { code: 'BR', name: 'Brazil', currency: 'BRL', dialCode: '+55', flag: '🇧🇷' },
]

const FREE_CREDITS: Record<string, string> = {
  NGN: '₦1,000',
  USD: '$2',
  GBP: '£1.60',
  EUR: '€1.80',
  CAD: 'C$2.60',
  AUD: 'A$3',
  INR: '₹168',
  ZAR: 'R38',
  KES: 'KSh258',
  GHS: 'GH₵24',
  JPY: '¥300',
  BRL: 'R$10',
}

const REFERRAL_SOURCES = [
  { value: '', label: 'Select how you found us' },
  { value: 'lablab', label: 'LabLab.ai Community' },
  { value: 'google', label: 'Google Search' },
  { value: 'twitter', label: 'X (Twitter)' },
  { value: 'telegram', label: 'Telegram' },
  { value: 'friend', label: 'Friend or Colleague' },
  { value: 'youtube', label: 'YouTube' },
  { value: 'blog', label: 'Blog or Article' },
  { value: 'hackathon', label: 'Hackathon' },
  { value: 'other', label: 'Other' },
]

type SignupStep = 'email' | 'details' | 'verification' | 'complete'

function PasswordStrength({
  password,
  onBreachStatusChange,
}: {
  password: string
  onBreachStatusChange?: (breached: boolean) => void
}) {
  const [isBreached, setIsBreached] = useState<boolean | null>(null)
  const [checkingBreach, setCheckingBreach] = useState(false)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    if (password.length < 8) {
      setIsBreached(null)
      onBreachStatusChange?.(false)
      return
    }

    if (debounceRef.current) clearTimeout(debounceRef.current)

    debounceRef.current = setTimeout(async () => {
      setCheckingBreach(true)
      try {
        const encoder = new TextEncoder()
        const hashBuffer = await crypto.subtle.digest('SHA-1', encoder.encode(password))
        const hashHex = Array.from(new Uint8Array(hashBuffer))
          .map((b) => b.toString(16).padStart(2, '0'))
          .join('')
          .toUpperCase()

        const prefix = hashHex.slice(0, 5)
        const suffix = hashHex.slice(5)
        const response = await fetch(`https://api.pwnedpasswords.com/range/${prefix}`)
        if (response.ok) {
          const text = await response.text()
          const breached = text.split('\n').some((line) => line.startsWith(suffix))
          setIsBreached(breached)
          onBreachStatusChange?.(breached)
        }
      } catch {
        setIsBreached(null)
      } finally {
        setCheckingBreach(false)
      }
    }, 150)

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current)
    }
  }, [password, onBreachStatusChange])

  const checks = {
    length: password.length >= 8,
    uppercase: /[A-Z]/.test(password),
    number: /[0-9]/.test(password),
    special: /[^A-Za-z0-9]/.test(password),
  }

  const strength = Object.values(checks).filter(Boolean).length

  const barClass = (level: number) => {
    if (isBreached) return level <= strength ? 'bg-destructive' : 'bg-border'
    if (level > strength) return 'bg-border'
    if (strength <= 1) return 'bg-destructive'
    if (strength === 2) return 'bg-accent'
    return 'bg-primary'
  }

  return (
    <div className="mt-2.5 space-y-1.5">
      <div className="flex gap-1.5">
        {[1, 2, 3, 4].map((level) => (
          <div key={level} className={`h-1 flex-1 rounded-full transition-colors ${barClass(level)}`} />
        ))}
      </div>
      <div className="flex items-center justify-between text-xs">
        <span className={isBreached ? 'text-destructive' : 'text-muted-foreground'}>
          {isBreached
            ? 'Password appeared in a known breach — choose another.'
            : !checks.length
              ? 'At least 8 characters required'
              : strength >= 3
                ? 'Strong password'
                : 'Add uppercase, number, or symbol'}
        </span>
        {checkingBreach && <Loader2 className="h-3 w-3 animate-spin text-muted-foreground" />}
      </div>
      {isBreached && (
        <div className="flex items-center gap-2 rounded-xl border border-destructive/30 bg-destructive/5 px-3 py-2 text-xs text-destructive">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          <span>Please choose a unique password not listed in public breaches.</span>
        </div>
      )}
    </div>
  )
}

const STORAGE_KEY = 'pictura_signup_form'

export default function SignupPage() {
  const [step, setStep] = useState<SignupStep>('email')
  const [lang, setLang] = useState<AuthLanguageCode>('en')
  const [langMenuOpen, setLangMenuOpen] = useState(false)
  const [checkingAuth, setCheckingAuth] = useState(true)
  const [detecting, setDetecting] = useState(true)
  const [showOptional, setShowOptional] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  // Form state
  const [email, setEmail] = useState('')
  const [fullName, setFullName] = useState('')
  const [password, setPassword] = useState('')
  const [country, setCountry] = useState('US')
  const [phoneNumber, setPhoneNumber] = useState('')
  const [referralSource, setReferralSource] = useState('')
  const [promoCode, setPromoCode] = useState('')
  const [captchaToken, setCaptchaToken] = useState<string | null>(null)
  const [captchaKey, setCaptchaKey] = useState(0)
  const [isPasswordBreached, setIsPasswordBreached] = useState(false)

  // 6 circular OTP digits
  const [otpDigits, setOtpDigits] = useState<string[]>(['', '', '', '', '', ''])
  const otpRefs = useRef<(HTMLInputElement | null)[]>([])

  // Submission & completion state
  const [loading, setLoading] = useState(false)
  const [resendTimer, setResendTimer] = useState(0)
  const [apiKey, setApiKey] = useState('')
  const [bonusCredits, setBonusCredits] = useState<string | null>(null)
  const [copiedKey, setCopiedKey] = useState(false)

  const langMenuRef = useRef<HTMLDivElement | null>(null)
  const copy = SIGNUP_TRANSLATIONS[lang]
  const currentLangOption = AUTH_LANGUAGES.find((item) => item.code === lang) || AUTH_LANGUAGES[0]
  const selectedCountry = COUNTRIES.find((c) => c.code === country) || COUNTRIES[0]
  const freeCredits = FREE_CREDITS[selectedCountry.currency] || '$2'
  const otpString = otpDigits.join('')

  // Close language dropdown on outside click
  useEffect(() => {
    const handleOutside = (event: MouseEvent) => {
      if (langMenuRef.current && !langMenuRef.current.contains(event.target as Node)) {
        setLangMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [])

  // Check if already authenticated
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const localToken = localStorage.getItem('pictura_session')
        if (!localToken) {
          setCheckingAuth(false)
          return
        }
        const res = await fetch('/api/developers/auth/session', {
          credentials: 'include',
          headers: { Authorization: `Bearer ${localToken}` },
        })
        const data = await res.json()
        if (data.authenticated && data.developer) {
          toast.success('Already logged in! Redirecting...')
          window.location.href = '/developers/dashboard'
          return
        }
      } catch {
        // Not signed in
      }
      setCheckingAuth(false)
    }
    checkAuth()
  }, [])

  // Restore draft (except password)
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      if (saved) {
        const data = JSON.parse(saved)
        if (data.fullName) setFullName(data.fullName)
        if (data.email) setEmail(data.email)
        if (data.country) setCountry(data.country)
        if (data.phoneNumber) setPhoneNumber(data.phoneNumber)
        if (data.referralSource) setReferralSource(data.referralSource)
        if (data.promoCode) setPromoCode(data.promoCode)
      }
    } catch {
      // Ignore draft parse errors
    }
  }, [])

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ fullName, email, country, phoneNumber, referralSource, promoCode })
      )
    } catch {
      // Ignore storage quota errors
    }
  }, [fullName, email, country, phoneNumber, referralSource, promoCode])

  // Country auto-detect
  useEffect(() => {
    const detectLocation = async () => {
      try {
        const res = await fetch('https://ipapi.co/json/')
        const data = await res.json()
        if (data.country_code) {
          const found = COUNTRIES.find((c) => c.code === String(data.country_code).toUpperCase())
          if (found) setCountry(found.code)
        }
      } catch {
        // Keep US default
      } finally {
        setDetecting(false)
      }
    }
    detectLocation()
  }, [])

  // Resend countdown timer
  useEffect(() => {
    if (resendTimer > 0) {
      const id = setTimeout(() => setResendTimer((prev) => prev - 1), 1000)
      return () => clearTimeout(id)
    }
  }, [resendTimer])

  const handleEmailContinue = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = email.trim()
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      toast.error('Please enter a valid email address')
      return
    }
    setEmail(trimmed)
    setStep('details')
  }

  const requestOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault()

    if (!fullName.trim() || !email.trim() || !password.trim()) {
      toast.error('Please complete your name, email, and password')
      return
    }
    if (password.length < 8) {
      toast.error('Password must be at least 8 characters')
      return
    }
    if (isPasswordBreached) {
      toast.error('Please choose a safer password')
      return
    }
    if (!captchaToken) {
      toast.error('Please wait for security verification to complete')
      return
    }

    setLoading(true)
    try {
      const res = await fetch('/api/developers/auth/request-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: email.trim(),
          password,
          country,
          currency: selectedCountry.currency,
          phoneNumber: phoneNumber ? `${selectedCountry.dialCode}${phoneNumber}` : '',
          captchaToken,
          referralSource,
          promoCode: promoCode.toUpperCase().trim(),
        }),
      })

      const data = await res.json().catch(() => ({}))
      if (res.ok) {
        setStep('verification')
        setOtpDigits(['', '', '', '', '', ''])
        setResendTimer(60)
        toast.success('Verification code sent to your email')
        setTimeout(() => otpRefs.current[0]?.focus(), 80)
      } else {
        toast.error(data.error || 'Failed to send verification code')
        setCaptchaToken(null)
        setCaptchaKey((prev) => prev + 1)
      }
    } catch {
      toast.error('Something went wrong. Please try again.')
      setCaptchaToken(null)
      setCaptchaKey((prev) => prev + 1)
    } finally {
      setLoading(false)
    }
  }

  const verifyOTP = useCallback(
    async (code: string) => {
      if (loading || code.length !== 6) return
      setLoading(true)
      try {
        const res = await fetch('/api/developers/auth/verify-otp', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: email.trim(), otp: code }),
        })

        const data = await res.json().catch(() => ({}))
        if (res.ok) {
          if (data.sessionToken) {
            localStorage.setItem('pictura_session', data.sessionToken)
            localStorage.setItem('pictura_developer', JSON.stringify(data.developer))
          }
          setApiKey(data.apiKey || '')
          setBonusCredits(data.bonusCredits || null)
          localStorage.removeItem(STORAGE_KEY)
          setStep('complete')
          toast.success('Account created successfully!')
        } else {
          toast.error(data.error || 'Invalid or expired verification code')
          setOtpDigits(['', '', '', '', '', ''])
          setTimeout(() => otpRefs.current[0]?.focus(), 50)
        }
      } catch {
        toast.error('Verification failed. Please try again.')
        setOtpDigits(['', '', '', '', '', ''])
      } finally {
        setLoading(false)
      }
    },
    [email, loading]
  )

  useEffect(() => {
    if (step === 'verification' && otpString.length === 6 && !loading) {
      verifyOTP(otpString)
    }
  }, [step, otpString, loading, verifyOTP])

  const handleOtpChange = (index: number, rawValue: string) => {
    const cleaned = rawValue.replace(/\D/g, '')
    if (!cleaned) {
      const next = [...otpDigits]
      next[index] = ''
      setOtpDigits(next)
      return
    }

    if (cleaned.length > 1) {
      const chars = cleaned.slice(0, 6).split('')
      const next = ['', '', '', '', '', '']
      chars.forEach((ch, idx) => {
        next[idx] = ch
      })
      setOtpDigits(next)
      const focusIdx = Math.min(chars.length, 5)
      otpRefs.current[focusIdx]?.focus()
      return
    }

    const next = [...otpDigits]
    next[index] = cleaned
    setOtpDigits(next)
    if (index < 5) {
      otpRefs.current[index + 1]?.focus()
    }
  }

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      otpRefs.current[index - 1]?.focus()
    } else if (e.key === 'ArrowLeft' && index > 0) {
      otpRefs.current[index - 1]?.focus()
    } else if (e.key === 'ArrowRight' && index < 5) {
      otpRefs.current[index + 1]?.focus()
    }
  }

  const handleOtpPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault()
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6)
    if (!pasted) return
    const next = ['', '', '', '', '', '']
    pasted.split('').forEach((ch, idx) => {
      next[idx] = ch
    })
    setOtpDigits(next)
    otpRefs.current[Math.min(pasted.length, 5)]?.focus()
  }

  const copyApiKey = () => {
    navigator.clipboard.writeText(apiKey)
    setCopiedKey(true)
    toast.success('API key copied!')
    setTimeout(() => setCopiedKey(false), 2000)
  }

  if (checkingAuth) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div
      dir={currentLangOption.dir || 'ltr'}
      className="min-h-screen bg-background text-foreground flex flex-col"
    >
      {/* Minimal Auth Top Header — Matching Fish Audio Auth Reference in Pictura's Warm Palette */}
      <header className="w-full px-5 sm:px-8 h-16 flex items-center justify-between">
        <Link href="/" prefetch={false} aria-label="Pictura home">
          <PicturaLogo size="sm" />
        </Link>

        <div className="flex items-center gap-2">
          {/* Language Picker Dropdown */}
          <div ref={langMenuRef} className="relative">
            <button
              type="button"
              onClick={() => setLangMenuOpen((prev) => !prev)}
              aria-expanded={langMenuOpen}
              aria-label="Select language"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-border bg-card text-foreground hover:bg-secondary transition-colors"
            >
              <Globe className="h-4 w-4" />
            </button>

            {langMenuOpen && (
              <div
                role="menu"
                aria-label={copy.allLanguages}
                className="absolute right-0 mt-2 w-48 rounded-2xl border border-border bg-card p-1.5 z-50"
              >
                <div className="px-3 py-2 text-xs font-medium text-muted-foreground border-b border-border mb-1">
                  {copy.allLanguages}
                </div>
                <div className="max-h-72 overflow-y-auto space-y-0.5">
                  {AUTH_LANGUAGES.map((option) => {
                    const selected = option.code === lang
                    return (
                      <button
                        key={option.code}
                        type="button"
                        role="menuitemradio"
                        aria-checked={selected}
                        onClick={() => {
                          setLang(option.code)
                          setLangMenuOpen(false)
                        }}
                        className={`w-full flex items-center justify-between rounded-xl px-3 py-2 text-sm transition-colors ${
                          selected
                            ? 'bg-secondary text-foreground font-medium'
                            : 'text-foreground/80 hover:bg-secondary/60'
                        }`}
                      >
                        <span>{option.label}</span>
                        {selected && <Check className="h-3.5 w-3.5 text-primary shrink-0" />}
                      </button>
                    )
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Home Button */}
          <Link
            href="/"
            prefetch={false}
            aria-label="Back to home"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-border bg-card text-foreground hover:bg-secondary transition-colors"
          >
            <Home className="h-4 w-4" />
          </Link>
        </div>
      </header>

      {/* Centered Auth Canvas */}
      <main className="flex-1 flex items-center justify-center px-5 py-10">
        <div className="w-full max-w-[400px]">
          {/* STEP 1: EMAIL-FIRST CREATE ACCOUNT */}
          {step === 'email' && (
            <div className="space-y-7">
              <div className="text-center space-y-2">
                <h1 className="text-2xl sm:text-[28px] font-semibold tracking-tight text-foreground">
                  {copy.createAccountTitle}
                </h1>
                <p className="text-sm text-muted-foreground">
                  {copy.createAccountSubtitle}
                </p>
              </div>

              <form onSubmit={handleEmailContinue} className="space-y-4">
                <div>
                  <label htmlFor="signup-email" className="sr-only">
                    {copy.emailPlaceholder}
                  </label>
                  <input
                    id="signup-email"
                    type="email"
                    autoComplete="email"
                    autoFocus
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={copy.emailPlaceholder}
                    className="w-full h-12 rounded-full border border-border bg-card px-5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary transition-colors"
                  />
                </div>

                <div className="flex items-center justify-between px-1 text-xs">
                  <span className="text-muted-foreground">
                    {copy.hasAccount}{' '}
                    <Link
                      href="/developers/login"
                      prefetch={false}
                      className="font-medium text-foreground underline underline-offset-4 hover:text-primary"
                    >
                      {copy.goToLogin}
                    </Link>
                  </span>
                  {!detecting && (
                    <span className="text-primary font-medium">{freeCredits} free</span>
                  )}
                </div>

                <button
                  type="submit"
                  className="w-full h-12 rounded-full bg-primary text-primary-foreground text-sm font-semibold hover:opacity-90 transition-opacity"
                >
                  {copy.continueBtn}
                </button>
              </form>

              {/* Divider */}
              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-border" />
                </div>
                <div className="relative flex justify-center text-xs">
                  <span className="bg-background px-3 text-muted-foreground">
                    {copy.orContinueWith}
                  </span>
                </div>
              </div>

              {/* Social Sign-Up Buttons */}
              <div className="grid grid-cols-3 gap-2.5">
                <a
                  href="/api/developers/auth/google"
                  className="h-11 rounded-full border border-border bg-card text-foreground text-xs font-medium hover:bg-secondary transition-colors flex items-center justify-center gap-2"
                >
                  <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                  </svg>
                  <span>Google</span>
                </a>
                <a
                  href="/api/developers/auth/github"
                  className="h-11 rounded-full border border-border bg-card text-foreground text-xs font-medium hover:bg-secondary transition-colors flex items-center justify-center gap-2"
                >
                  <GitHubIcon className="h-4 w-4 shrink-0" />
                  <span>GitHub</span>
                </a>
                <a
                  href="/api/developers/auth/apple"
                  className="h-11 rounded-full border border-border bg-card text-foreground text-xs font-medium hover:bg-secondary transition-colors flex items-center justify-center gap-2"
                >
                  <svg className="h-4 w-4 shrink-0 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M17.05 20.28c-.98.95-2.05.88-3.08.4-1.09-.5-2.08-.48-3.24 0-1.44.62-2.2.44-3.06-.4C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z" />
                  </svg>
                  <span>Apple</span>
                </a>
              </div>
            </div>
          )}

          {/* STEP 2: ACCOUNT DETAILS & CAPTCHA */}
          {step === 'details' && (
            <div className="space-y-6">
              <div className="text-center space-y-2">
                <button
                  type="button"
                  onClick={() => setStep('email')}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground mb-1"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  {copy.backToEmail} · <span className="text-foreground">{email}</span>
                </button>
                <h1 className="text-2xl font-semibold tracking-tight text-foreground">
                  {copy.accountDetailsTitle}
                </h1>
                <p className="text-sm text-muted-foreground">
                  {copy.accountDetailsSubtitle} ({freeCredits})
                </p>
              </div>

              <form onSubmit={requestOtp} className="space-y-4">
                <div>
                  <label htmlFor="signup-name" className="block text-xs font-medium text-foreground mb-1.5 px-1">
                    {copy.nameLabel}
                  </label>
                  <input
                    id="signup-name"
                    type="text"
                    autoFocus
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder={copy.namePlaceholder}
                    className="w-full h-12 rounded-full border border-border bg-card px-5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary"
                  />
                </div>

                <div>
                  <label htmlFor="signup-password" className="block text-xs font-medium text-foreground mb-1.5 px-1">
                    {copy.passwordLabel}
                  </label>
                  <div className="relative">
                    <input
                      id="signup-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={copy.passwordPlaceholder}
                      className="w-full h-12 rounded-full border border-border bg-card pl-5 pr-12 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary"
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
                  {password && (
                    <PasswordStrength
                      password={password}
                      onBreachStatusChange={setIsPasswordBreached}
                    />
                  )}
                </div>

                <div>
                  <label htmlFor="signup-country" className="block text-xs font-medium text-foreground mb-1.5 px-1">
                    {copy.countryLabel}
                  </label>
                  <div className="relative">
                    <select
                      id="signup-country"
                      value={country}
                      onChange={(e) => setCountry(e.target.value)}
                      className="w-full h-12 rounded-full border border-border bg-card pl-5 pr-10 text-sm text-foreground appearance-none focus:outline-none focus:border-primary"
                    >
                      {COUNTRIES.map((c) => (
                        <option key={c.code} value={c.code}>
                          {c.flag} {c.name} ({c.currency})
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
                  </div>
                </div>

                {/* Collapsible optional fields */}
                <div className="rounded-2xl border border-border bg-card/60 px-4 py-3">
                  <button
                    type="button"
                    onClick={() => setShowOptional((prev) => !prev)}
                    aria-expanded={showOptional}
                    className="w-full flex items-center justify-between text-xs font-medium text-muted-foreground hover:text-foreground"
                  >
                    <span>{copy.optionalDetails}</span>
                    <ChevronDown
                      className={`h-4 w-4 transition-transform ${showOptional ? 'rotate-180' : ''}`}
                    />
                  </button>

                  {showOptional && (
                    <div className="mt-3 pt-3 border-t border-border space-y-3">
                      <div className="flex gap-2">
                        <span className="flex items-center justify-center px-3 h-10 rounded-full bg-secondary border border-border text-xs text-muted-foreground shrink-0">
                          {selectedCountry.dialCode}
                        </span>
                        <input
                          type="tel"
                          value={phoneNumber}
                          onChange={(e) => setPhoneNumber(e.target.value.replace(/\D/g, ''))}
                          placeholder="Phone number"
                          className="flex-1 h-10 rounded-full border border-border bg-background px-4 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary"
                        />
                      </div>

                      <select
                        aria-label="How did you hear about us"
                        value={referralSource}
                        onChange={(e) => setReferralSource(e.target.value)}
                        className="w-full h-10 rounded-full border border-border bg-background px-4 text-xs text-foreground focus:outline-none focus:border-primary"
                      >
                        {REFERRAL_SOURCES.map((src) => (
                          <option key={src.value} value={src.value}>
                            {src.label}
                          </option>
                        ))}
                      </select>

                      <input
                        type="text"
                        value={promoCode}
                        onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                        placeholder="Promo code"
                        className="w-full h-10 rounded-full border border-border bg-background px-4 text-xs text-foreground placeholder:text-muted-foreground uppercase focus:outline-none focus:border-primary"
                      />
                    </div>
                  )}
                </div>

                {/* Compact automatic PicturaCAPTCHA */}
                <SmartCaptcha
                  key={captchaKey}
                  onVerify={(token) => setCaptchaToken(token)}
                />

                <button
                  type="submit"
                  disabled={loading || !captchaToken || isPasswordBreached}
                  className="w-full h-12 rounded-full bg-primary text-primary-foreground text-sm font-semibold hover:opacity-90 transition-opacity disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      {copy.sendingCode}
                    </>
                  ) : (
                    copy.continueBtn
                  )}
                </button>
              </form>
            </div>
          )}

          {/* STEP 3: 6 CIRCULAR OTP INPUTS — MATCHING FISH AUDIO REFERENCE */}
          {step === 'verification' && (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                if (otpString.length === 6) verifyOTP(otpString)
              }}
              className="space-y-7"
            >
              <div className="text-center space-y-2">
                <h1 className="text-2xl sm:text-[28px] font-semibold tracking-tight text-foreground">
                  {copy.verifyTitle}
                </h1>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {copy.verifySubtitle}
                </p>
                <p className="text-xs font-medium text-foreground pt-1">{email}</p>
              </div>

              {/* 6 Circular OTP Inputs */}
              <div
                className="flex items-center justify-center gap-2.5 sm:gap-3"
                dir="ltr"
              >
                {otpDigits.map((digit, index) => (
                  <input
                    key={index}
                    ref={(el) => {
                      otpRefs.current[index] = el
                    }}
                    type="text"
                    inputMode="numeric"
                    autoComplete={index === 0 ? 'one-time-code' : 'off'}
                    aria-label={`Verification digit ${index + 1}`}
                    maxLength={6}
                    value={digit}
                    disabled={loading}
                    onChange={(e) => handleOtpChange(index, e.target.value)}
                    onKeyDown={(e) => handleOtpKeyDown(index, e)}
                    onPaste={handleOtpPaste}
                    className={`h-12 w-12 sm:h-[52px] sm:w-[52px] rounded-full border text-center font-mono text-lg font-semibold text-foreground bg-card focus:outline-none transition-colors ${
                      digit
                        ? 'border-primary'
                        : 'border-border focus:border-primary'
                    }`}
                  />
                ))}
              </div>

              <button
                type="submit"
                disabled={loading || otpString.length !== 6}
                className="w-full h-12 rounded-full bg-primary text-primary-foreground text-sm font-semibold hover:opacity-90 transition-opacity disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Verifying...
                  </>
                ) : (
                  copy.continueBtn
                )}
              </button>

              <div className="text-center space-y-2 text-xs text-muted-foreground">
                <p>
                  {copy.didNotReceive}{' '}
                  {resendTimer > 0 ? (
                    <span className="font-mono tabular-nums font-medium text-foreground">
                      {copy.resendOtp} ({resendTimer}s)
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setStep('details')
                        setCaptchaToken(null)
                        setCaptchaKey((prev) => prev + 1)
                        toast.info('Confirm security check to resend your code')
                      }}
                      className="font-medium text-primary hover:underline"
                    >
                      {copy.resendOtp}
                    </button>
                  )}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setStep('email')
                    setOtpDigits(['', '', '', '', '', ''])
                  }}
                  className="text-muted-foreground hover:text-foreground underline underline-offset-4"
                >
                  {copy.changeEmail}
                </button>
              </div>
            </form>
          )}

          {/* STEP 4: WELCOME & API KEY */}
          {step === 'complete' && (
            <div className="space-y-6 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-primary">
                <CheckCircle2 className="h-7 w-7" />
              </div>

              <div className="space-y-1.5">
                <h1 className="text-2xl font-semibold text-foreground">
                  {copy.welcomeTitle}
                </h1>
                <p className="text-sm text-muted-foreground">
                  Your account is ready with <span className="font-medium text-primary">{freeCredits}</span> in starter credits.
                </p>
                {bonusCredits && (
                  <p className="text-xs font-medium text-primary">
                    Bonus applied: +{bonusCredits} promo credits
                  </p>
                )}
              </div>

              {apiKey && (
                <div className="rounded-2xl border border-border bg-card p-4 text-left space-y-2">
                  <p className="text-xs font-medium text-muted-foreground">Your API Key</p>
                  <div className="flex items-center gap-2">
                    <code className="flex-1 rounded-xl border border-border bg-background px-3 py-2 font-mono text-xs text-foreground truncate">
                      {apiKey}
                    </code>
                    <button
                      type="button"
                      onClick={copyApiKey}
                      aria-label="Copy API key"
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border bg-background text-foreground hover:bg-secondary"
                    >
                      {copiedKey ? <Check className="h-4 w-4 text-primary" /> : <Copy className="h-4 w-4" />}
                    </button>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Save this key securely now — it will not be shown again.
                  </p>
                </div>
              )}

              <div className="space-y-2.5">
                <Link
                  href="/developers/dashboard"
                  className="flex w-full h-12 items-center justify-center rounded-full bg-primary text-primary-foreground text-sm font-semibold hover:opacity-90 transition-opacity"
                >
                  {copy.goToDashboard}
                </Link>
                <Link
                  href="/voice-studio"
                  className="flex w-full h-12 items-center justify-center rounded-full border border-border bg-card text-foreground text-sm font-medium hover:bg-secondary transition-colors"
                >
                  {copy.openVoiceStudio}
                </Link>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Quiet Legal Footer */}
      <footer className="w-full px-5 py-6 text-center text-xs text-muted-foreground">
        {copy.termsPrefix}{' '}
        <Link href="/terms" className="underline underline-offset-4 hover:text-foreground">
          {copy.termsLink}
        </Link>{' '}
        {copy.andWord}{' '}
        <Link href="/privacy" className="underline underline-offset-4 hover:text-foreground">
          {copy.privacyLink}
        </Link>
        .
      </footer>
    </div>
  )
}
