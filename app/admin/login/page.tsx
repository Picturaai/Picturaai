'use client'

import { FormEvent, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { PicturaLogo } from '@/components/pictura/pictura-logo'

export default function AdminLoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [checkingStatus, setCheckingStatus] = useState(true)
  const [needsBootstrap, setNeedsBootstrap] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => {
    fetch('/api/admin/auth/status', { credentials: 'include' })
      .then((res) => res.json())
      .then((data) => {
        if (data.authenticated) {
          router.replace(data.role === 'staff' ? '/staff/dashboard' : '/admin')
          return
        }
        setNeedsBootstrap(Boolean(data.needsBootstrap))
      })
      .catch(() => {})
      .finally(() => setCheckingStatus(false))
  }, [router])

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setMessage('')

    if (needsBootstrap && password !== confirmPassword) {
      setMessage('Passwords do not match.')
      return
    }

    setLoading(true)
    try {
      const endpoint = needsBootstrap ? '/api/admin/auth/bootstrap' : '/api/admin/auth/login'
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'PicturaAdmin',
        },
        credentials: 'include',
        body: JSON.stringify({ email, password }),
      })
      const data = await res.json()
      if (!res.ok) {
        setMessage(data.error || 'Authentication failed')
        return
      }
      router.push(data.role === 'staff' ? '/staff/dashboard' : '/admin')
    } catch {
      setMessage('Network error. Try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="min-h-screen bg-background text-foreground grid place-items-center px-4">
      <form onSubmit={onSubmit} className="w-full max-w-md rounded-2xl border border-border bg-card p-6">
        <div className="mb-5 flex items-center justify-between">
          <PicturaLogo size="sm" />
          <Link href="/" className="text-xs text-muted-foreground hover:text-foreground transition-colors">
            Back to Home
          </Link>
        </div>

        {checkingStatus ? (
          <p className="py-6 text-center text-sm text-muted-foreground">Checking admin status...</p>
        ) : (
          <>
            <h1 className="text-xl font-semibold tracking-tight text-foreground">
              {needsBootstrap ? 'Set up Admin Account' : 'Admin Sign In'}
            </h1>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              {needsBootstrap
                ? 'First-run setup: claim the administrator account to manage homepage PicturaSound songs, users, and reports.'
                : 'Sign in with your administrator or staff credentials.'}
            </p>

            <div className="mt-5 grid gap-3">
              <div>
                <label htmlFor="admin-email" className="block text-xs font-medium text-foreground mb-1">
                  Email
                </label>
                <input
                  id="admin-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@picturaai.sbs"
                  className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="admin-password" className="block text-xs font-medium text-foreground mb-1">
                  Password
                </label>
                <input
                  id="admin-password"
                  type="password"
                  required
                  minLength={needsBootstrap ? 8 : 1}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={needsBootstrap ? 'Minimum 8 characters' : 'Password'}
                  className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none"
                />
              </div>

              {needsBootstrap && (
                <div>
                  <label htmlFor="admin-confirm" className="block text-xs font-medium text-foreground mb-1">
                    Confirm password
                  </label>
                  <input
                    id="admin-confirm"
                    type="password"
                    required
                    minLength={8}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="mt-1 h-10 rounded-xl bg-foreground text-background text-sm font-medium transition-opacity hover:opacity-90 disabled:opacity-60"
              >
                {loading
                  ? needsBootstrap
                    ? 'Creating admin account...'
                    : 'Signing in...'
                  : needsBootstrap
                    ? 'Claim Admin Access'
                    : 'Sign in'}
              </button>
            </div>
            {message ? <p className="mt-3 text-xs text-destructive">{message}</p> : null}
          </>
        )}
      </form>
    </main>
  )
}
