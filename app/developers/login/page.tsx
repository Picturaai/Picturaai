'use client'

import { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import {
  Loader2,
  Languages,
  Home,
  Check,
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

const LOGIN_TITLES: Record<AuthLanguageCode, { title: string; subtitle: string; loginBtn: string; forgot: string; noAccount: string; signUp: string }> = {
  en: {
    title: 'Log in',
    subtitle: 'Enter your email and password to access your account',
    loginBtn: 'Log in',
    forgot: 'Forgot password',
    noAccount: "Don't have an account?",
    signUp: 'Sign up',
  },
  zh: {
    title: '登录',
    subtitle: '输入您的电子邮箱和密码以访问账户',
    loginBtn: '登录',
    forgot: '忘记密码',
    noAccount: '还没有账户？',
    signUp: '立即注册',
  },
  es: {
    title: 'Iniciar sesión',
    subtitle: 'Ingresa tu correo y contraseña para continuar',
    loginBtn: 'Iniciar sesión',
    forgot: '¿Olvidaste tu contraseña?',
    noAccount: '¿No tienes una cuenta?',
    signUp: 'Registrarse',
  },
  ja: {
    title: 'ログイン',
    subtitle: 'メールアドレスとパスワードを入力してください',
    loginBtn: 'ログイン',
    forgot: 'パスワードをお忘れですか？',
    noAccount: 'アカウントをお持ちでないですか？',
    signUp: '新規登録',
  },
  ko: {
    title: '로그인',
    subtitle: '계정에 접근하려면 이메일과 비밀번호를 입력하세요',
    loginBtn: '로그인',
    forgot: '비밀번호를 잊으셨나요?',
    noAccount: '계정이 없으신가요?',
    signUp: '회원가입',
  },
  fr: {
    title: 'Connexion',
    subtitle: 'Saisissez votre e-mail et votre mot de passe',
    loginBtn: 'Se connecter',
    forgot: 'Mot de passe oublié',
    noAccount: 'Pas encore de compte ?',
    signUp: 'Créer un compte',
  },
  ar: {
    title: 'تسجيل الدخول',
    subtitle: 'أدخل بريدك الإلكتروني وكلمة المرور للمتابعة',
    loginBtn: 'تسجيل الدخول',
    forgot: 'نسيت كلمة المرور؟',
    noAccount: 'ليس لديك حساب؟',
    signUp: 'إنشاء حساب',
  },
  de: {
    title: 'Anmelden',
    subtitle: 'Gib deine E-Mail-Adresse und dein Passwort ein',
    loginBtn: 'Anmelden',
    forgot: 'Passwort vergessen',
    noAccount: 'Noch kein Konto?',
    signUp: 'Registrieren',
  },
  pt: {
    title: 'Entrar',
    subtitle: 'Digite seu e-mail e senha para acessar sua conta',
    loginBtn: 'Entrar',
    forgot: 'Esqueceu a senha?',
    noAccount: 'Não tem uma conta?',
    signUp: 'Criar conta',
  },
  ru: {
    title: 'Вход',
    subtitle: 'Введите почту и пароль для входа в аккаунт',
    loginBtn: 'Войти',
    forgot: 'Забыли пароль?',
    noAccount: 'Нет аккаунта?',
    signUp: 'Регистрация',
  },
}

function getSafeRedirectPath(): string {
  if (typeof window === 'undefined') return '/developers/dashboard'
  const params = new URLSearchParams(window.location.search)
  const raw = params.get('redirect') || ''
  if (raw.startsWith('/') && !raw.startsWith('//') && !raw.includes('://')) {
    return raw
  }
  return '/developers/dashboard'
}

export default function DeveloperLoginPage() {
  const [lang, setLang] = useState<AuthLanguageCode>('en')
  const [langMenuOpen, setLangMenuOpen] = useState(false)
  const langMenuRef = useRef<HTMLDivElement | null>(null)

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [captchaToken, setCaptchaToken] = useState<string | null>(null)
  const [captchaKey, setCaptchaKey] = useState(0)
  const [loading, setLoading] = useState(false)
  const [checkingAuth, setCheckingAuth] = useState(true)

  const sharedCopy = SIGNUP_TRANSLATIONS[lang]
  const loginCopy = LOGIN_TITLES[lang]
  const currentLangOption = AUTH_LANGUAGES.find((l) => l.code === lang) || AUTH_LANGUAGES[0]

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search)
      const unavailable = params.get('oauth_unavailable')
      if (unavailable) {
        const label =
          unavailable === 'google' ? 'Google' : unavailable === 'github' ? 'GitHub' : 'Apple'
        toast.info(`${label} sign-in isn't enabled on this server yet — please sign in with Email.`)
        params.delete('oauth_unavailable')
        const clean = params.toString()
        window.history.replaceState({}, '', `${window.location.pathname}${clean ? `?${clean}` : ''}`)
      }
    }
    const handleClickOutside = (e: MouseEvent) => {
      if (langMenuRef.current && !langMenuRef.current.contains(e.target as Node)) {
        setLangMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const localToken = localStorage.getItem('pictura_session')
        const headers: HeadersInit = {}
        if (localToken) {
          headers['Authorization'] = `Bearer ${localToken}`
        }

        const res = await fetch('/api/developers/auth/session', {
          credentials: 'include',
          headers,
        })
        const data = await res.json()

        if (data.authenticated && data.developer) {
          toast.success('Already signed in! Redirecting...')
          window.location.href = getSafeRedirectPath()
          return
        }
      } catch {
        // Not signed in
      }
      setCheckingAuth(false)
    }

    checkAuth()
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!email.trim() || !password) {
      toast.error('Please enter both email and password')
      return
    }

    if (!captchaToken) {
      toast.error('Please complete the security verification')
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

      const data = await res.json()

      if (res.ok && data.success) {
        if (data.token) {
          localStorage.setItem('pictura_session', data.token)
        }
        if (data.developer) {
          localStorage.setItem('pictura_developer', JSON.stringify(data.developer))
        }
        toast.success('Welcome back!')
        window.location.href = getSafeRedirectPath()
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
      {/* Minimal Auth Top Header — Exact Twin of Signup */}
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
              <Languages className="h-4 w-4" />
            </button>

            {langMenuOpen && (
              <div
                role="menu"
                aria-label={sharedCopy.allLanguages}
                className="absolute right-0 mt-2 w-48 rounded-2xl border border-border bg-card p-1.5 z-50"
              >
                <div className="px-3 py-2 text-xs font-medium text-muted-foreground border-b border-border mb-1">
                  {sharedCopy.allLanguages}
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
                            ? 'bg-secondary font-medium text-foreground'
                            : 'text-foreground/80 hover:bg-secondary/60'
                        }`}
                      >
                        <span>{option.label}</span>
                        {selected && <Check className="h-3.5 w-3.5 text-primary" />}
                      </button>
                    )
                  })}
                </div>
              </div>
            )}
          </div>

          <Link
            href="/"
            prefetch={false}
            aria-label="Return home"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-border bg-card text-foreground hover:bg-secondary transition-colors"
          >
            <Home className="h-4 w-4" />
          </Link>
        </div>
      </header>

      {/* Main Centered Auth Column */}
      <main className="flex-1 flex items-center justify-center px-5 py-10">
        <div className="w-full max-w-[420px] space-y-6">
          <div className="text-center space-y-2">
            <h1 className="text-2xl sm:text-[28px] font-semibold tracking-tight text-foreground">
              {loginCopy.title}
            </h1>
            <p className="text-sm text-muted-foreground">{loginCopy.subtitle}</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label htmlFor="login-email" className="sr-only">
                {sharedCopy.emailPlaceholder}
              </label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={sharedCopy.emailPlaceholder}
                className="w-full h-12 px-5 rounded-full bg-card border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary transition-colors"
              />
            </div>

            <div className="relative">
              <label htmlFor="login-password" className="sr-only">
                {sharedCopy.passwordLabel}
              </label>
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={sharedCopy.passwordLabel}
                className="w-full h-12 pl-5 pr-12 rounded-full bg-card border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>

            <div className="flex items-center justify-between px-1 text-xs">
              <span className="text-muted-foreground">
                {loginCopy.noAccount}{' '}
                <Link
                  href="/developers/signup"
                  prefetch={false}
                  className="font-medium text-foreground underline underline-offset-4 hover:text-primary transition-colors"
                >
                  {loginCopy.signUp}
                </Link>
              </span>
              <button
                type="button"
                onClick={() =>
                  toast.info('Contact support@picturaai.sbs or sign in with Google/GitHub to recover access.')
                }
                className="text-muted-foreground hover:text-foreground transition-colors"
              >
                {loginCopy.forgot}
              </button>
            </div>

            <div className="pt-1">
              <SmartCaptcha
                key={captchaKey}
                onVerify={(token) => setCaptchaToken(token)}
              />
            </div>

            <button
              type="submit"
              disabled={loading || !captchaToken}
              className="w-full h-12 rounded-full bg-primary text-primary-foreground text-sm font-semibold hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Signing in...
                </>
              ) : (
                loginCopy.loginBtn
              )}
            </button>
          </form>

          {/* Divider */}
          <div className="relative py-1">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-border" />
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="bg-background px-3 text-muted-foreground">
                {sharedCopy.orContinueWith}
              </span>
            </div>
          </div>

          {/* Pill Social Sign-In Buttons — Exact Match to Signup */}
          <div className="grid grid-cols-3 gap-2.5">
            <a
              href="/api/developers/auth/google?action=login&redirect=/developers/login"
              className="h-11 px-3 rounded-full border border-border bg-card text-foreground text-sm font-medium hover:bg-secondary transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
            >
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
              <span className="text-xs font-medium">Google</span>
            </a>

            <a
              href="/api/developers/auth/github?action=login&redirect=/developers/login"
              className="h-11 px-3 rounded-full border border-border bg-card text-foreground text-sm font-medium hover:bg-secondary transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <GitHubIcon className="h-4 w-4 shrink-0" />
              <span className="text-xs font-medium">GitHub</span>
            </a>

            <a
              href="/api/developers/auth/apple?action=login&redirect=/developers/login"
              className="h-11 px-3 rounded-full border border-border bg-card text-foreground text-sm font-medium hover:bg-secondary transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <svg className="h-4 w-4 shrink-0 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z" />
              </svg>
              <span className="text-xs font-medium">Apple</span>
            </a>
          </div>
        </div>
      </main>

      {/* Minimal Legal Footer — Exact Match to Signup */}
      <footer className="py-5 px-5 text-center text-xs text-muted-foreground">
        {sharedCopy.termsPrefix}{' '}
        <Link href="/legal" className="underline underline-offset-4 hover:text-foreground">
          {sharedCopy.termsLink}
        </Link>{' '}
        {sharedCopy.andWord}{' '}
        <Link href="/legal" className="underline underline-offset-4 hover:text-foreground">
          {sharedCopy.privacyLink}
        </Link>
        .
      </footer>
    </div>
  )
}
