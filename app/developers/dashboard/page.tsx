'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import Link from 'next/link'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { LogoutModal } from '@/components/pictura/auth-modals'
import {
  Home,
  KeyRound,
  Plus,
  Copy,
  Check,
  Trash2,
  CreditCard,
  Settings,
  LogOut,
  BookOpenText,
  Code2,
  ChevronsUpDown,
  Loader2,
  X,
  Activity,
  Lock,
  Eye,
  EyeOff,
  TerminalSquare,
  Aperture,
  Search,
  MoreHorizontal,
  SlidersHorizontal,
  Info,
  FileText,
  BarChart2,
  Users,
} from 'lucide-react'
import { PicturaIcon } from '@/components/pictura/pictura-logo'
import './developer-dashboard.css'
import { DeveloperOverview } from '@/components/pictura/developer-overview'
import { DeveloperActivityCard } from '@/components/pictura/developer-activity-card'
import {
  CreateApiKeyModal,
  type CreateKeyFormState,
} from '@/components/pictura/create-api-key-modal'
import {
  filterApiKeys,
  createOrganizationRecord,
  type UserOrganization,
} from '@/lib/platform-utils'

interface ApiKey {
  id: string
  name: string
  keyPreview: string
  secret_key?: string | null
  createdAt: string
  lastUsed: string | null
  requestsCount: number
  isActive: boolean
  project?: string
  permissions?: string
  ownedBy?: string
  expiration?: string
}

interface Developer {
  id: string
  email: string
  name: string
  creditsBalance: number
  currency: string
  tier: string
  createdAt: string
  lastLogin: string | null
  apiKeys: ApiKey[]
  usage: {
    thisMonth: number
    lastMonth: number
    totalRequests: number
  }
  transactions: {
    id: string
    type: string
    amount: number
    description: string
    balanceAfter: number
    createdAt: string
  }[]
}

type OrganizationOption = UserOrganization

const CURRENCY_SYMBOLS: Record<string, string> = {
  NGN: '₦',
  USD: '$',
  GBP: '£',
  EUR: '€',
  CAD: 'C$',
  AUD: 'A$',
  INR: '₹',
  ZAR: 'R',
  KES: 'KSh',
  GHS: 'GH₵',
  JPY: '¥',
  BRL: 'R$',
}

type ActiveTab = 'home' | 'api-keys' | 'usage' | 'billing' | 'settings'
type BillingSubTab = 'overview' | 'payment-methods' | 'billing-history'

const DEFAULT_KEY_FORM: CreateKeyFormState = {
  name: '',
}

export default function DeveloperDashboard() {
  const [developer, setDeveloper] = useState<Developer | null>(null)
  const [loading, setLoading] = useState(true)
  const [showOrgPicker, setShowOrgPicker] = useState(false)
  const [activeOrgId, setActiveOrgId] = useState<string>('personal')
  const [customOrgs, setCustomOrgs] = useState<OrganizationOption[]>([])
  const [showCreateOrgModal, setShowCreateOrgModal] = useState(false)
  const [newOrgName, setNewOrgName] = useState('')
  const [newOrgRole, setNewOrgRole] = useState('API organization')
  const [newOrgAccent, setNewOrgAccent] = useState<'dark' | 'primary'>('dark')

  const [activeTab, setActiveTab] = useState<ActiveTab>('home')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [dismissedGetStarted, setDismissedGetStarted] = useState(false)
  const [dismissedCreditsPromo, setDismissedCreditsPromo] = useState(false)

  // API Key creation & management
  const [showCreateKey, setShowCreateKey] = useState(false)
  const [keyForm, setKeyForm] = useState<CreateKeyFormState>(DEFAULT_KEY_FORM)
  const [apiKeySearch, setApiKeySearch] = useState('')
  const [showKeyActionsMenu, setShowKeyActionsMenu] = useState(false)
  const [creatingKey, setCreatingKey] = useState(false)
  const [newlyCreatedKey, setNewlyCreatedKey] = useState<string | null>(null)
  const [copiedKey, setCopiedKey] = useState(false)
  const [showSecretFor, setShowSecretFor] = useState<string | null>(null)
  const [keyToDelete, setKeyToDelete] = useState<ApiKey | null>(null)
  const [deletingKey, setDeletingKey] = useState(false)

  // Billing & Profile
  const [billingSubTab, setBillingSubTab] = useState<BillingSubTab>('overview')
  const [showBillingCreditInfo, setShowBillingCreditInfo] = useState(false)
  const [showUsageLimitsEditor, setShowUsageLimitsEditor] = useState(false)
  const [monthlySpendLimit, setMonthlySpendLimit] = useState<number>(50)
  const [showPricingModal, setShowPricingModal] = useState(false)
  const [selectedPlan, setSelectedPlan] = useState<{
    name: string
    credits: number
    price: number
  } | null>(null)
  const [processingPayment, setProcessingPayment] = useState(false)
  const [editableName, setEditableName] = useState('')
  const [savingName, setSavingName] = useState(false)
  const [pendingPaymentUrl, setPendingPaymentUrl] = useState<string | null>(null)
  const [showDeleteAccountDialog, setShowDeleteAccountDialog] = useState(false)
  const [deletingAccount, setDeletingAccount] = useState(false)
  const [logoutModalOpen, setLogoutModalOpen] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)

  const openCreateKeyModal = () => {
    setKeyForm(DEFAULT_KEY_FORM)
    setNewlyCreatedKey(null)
    setShowKeyActionsMenu(false)
    setShowCreateKey(true)
  }

  const organizations: OrganizationOption[] = useMemo(() => {
    const personalName = developer?.name?.trim() || 'Personal'
    const defaults: OrganizationOption[] = [
      {
        id: 'personal',
        name: personalName,
        initial: personalName.charAt(0).toUpperCase() || 'P',
        role: 'API organization',
        accent: 'primary',
      },
    ]
    return [...defaults, ...customOrgs]
  }, [developer?.name, customOrgs])

  const activeOrg =
    organizations.find((o) => o.id === activeOrgId) || organizations[0]

  const fetchDashboard = useCallback(async () => {
    try {
      const localToken =
        typeof window !== 'undefined'
          ? localStorage.getItem('pictura_session')
          : null

      const headers: HeadersInit = {}
      if (localToken) {
        headers['Authorization'] = `Bearer ${localToken}`
      }

      // Verify active developer session before loading private workspace
      const sessionRes = await fetch('/api/developers/auth/session', {
        credentials: 'include',
        headers,
      })
      const sessionData = await sessionRes.json().catch(() => ({ authenticated: false }))

      if (!sessionData?.authenticated) {
        if (localToken) {
          localStorage.removeItem('pictura_session')
          localStorage.removeItem('pictura_developer')
        }
        const redirectTarget = encodeURIComponent(window.location.pathname + window.location.search)
        window.location.replace(`/developers/login?redirect=${redirectTarget}`)
        return
      }

      const res = await fetch('/api/developers/dashboard', {
        credentials: 'include',
        headers,
      })

      if (!res.ok) {
        const redirectTarget = encodeURIComponent(window.location.pathname + window.location.search)
        if (res.status === 401) {
          localStorage.removeItem('pictura_session')
          localStorage.removeItem('pictura_developer')
          window.location.replace(`/developers/login?redirect=${redirectTarget}`)
          return
        }
        const errorData = await res.json().catch(() => ({}))
        toast.error(errorData.error || 'Failed to load developer platform')
        window.location.replace(`/developers/login?redirect=${redirectTarget}`)
        return
      }

      const data = await res.json()
      setDeveloper(data)
      setLoading(false)
    } catch {
      window.location.replace('/developers/login')
    }
  }, [])

  useEffect(() => {
    fetchDashboard()
  }, [fetchDashboard])

  useEffect(() => {
    if (developer?.name) setEditableName(developer.name)
  }, [developer?.name])

  useEffect(() => {
    const savedDismissed = localStorage.getItem('pictura_platform_dismissed_get_started')
    if (savedDismissed === 'true') setDismissedGetStarted(true)

    const savedLimit = localStorage.getItem('pictura_monthly_spend_limit')
    if (savedLimit && !Number.isNaN(Number(savedLimit))) {
      setMonthlySpendLimit(Number(savedLimit))
    }

    try {
      const savedOrgsRaw = localStorage.getItem('pictura_custom_organizations')
      if (savedOrgsRaw) {
        const parsed = JSON.parse(savedOrgsRaw)
        if (Array.isArray(parsed)) {
          setCustomOrgs(parsed.filter((o) => o && typeof o.id === 'string' && typeof o.name === 'string'))
        }
      }
      const savedSelectedOrg = localStorage.getItem('pictura_selected_org')
      if (savedSelectedOrg) setActiveOrgId(savedSelectedOrg)
    } catch {
      // ignore malformed localStorage
    }

    const urlParams = new URLSearchParams(window.location.search)
    const tabParam = urlParams.get('tab')
    if (
      tabParam === 'home' ||
      tabParam === 'api-keys' ||
      tabParam === 'usage' ||
      tabParam === 'billing' ||
      tabParam === 'settings'
    ) {
      setActiveTab(tabParam)
    }

    const paymentState = urlParams.get('payment')
    const pendingUrl = localStorage.getItem('pictura_pending_payment_url')
    if (pendingUrl) setPendingPaymentUrl(pendingUrl)

    if (paymentState === 'success') {
      localStorage.removeItem('pictura_pending_payment_url')
      setPendingPaymentUrl(null)
      toast.success('Payment successful! Credits will reflect shortly.')
    } else if (paymentState === 'cancel' || paymentState === 'cancelled') {
      toast.info('Payment pending. You can resume checkout from Billing.')
    }
  }, [])

  const handleSelectOrg = (orgId: string) => {
    setActiveOrgId(orgId)
    localStorage.setItem('pictura_selected_org', orgId)
    setShowOrgPicker(false)
    const chosen = organizations.find((o) => o.id === orgId)
    if (chosen) {
      toast.success(`Local workspace label: ${chosen.name}`)
    }
  }

  const handleCreateOrganization = () => {
    const result = createOrganizationRecord({
      name: newOrgName,
      role: newOrgRole,
      accent: newOrgAccent,
      existingIds: organizations.map((o) => o.id),
    })

    if (!result.ok) {
      toast.error(result.error)
      return
    }

    const nextCustom = [...customOrgs, result.organization]
    setCustomOrgs(nextCustom)
    localStorage.setItem('pictura_custom_organizations', JSON.stringify(nextCustom))
    setActiveOrgId(result.organization.id)
    localStorage.setItem('pictura_selected_org', result.organization.id)
    setNewOrgName('')
    setNewOrgRole('API organization')
    setNewOrgAccent('dark')
    setShowCreateOrgModal(false)
    setShowOrgPicker(false)
    toast.success(`Created local label "${result.organization.name}"`)
  }

  const handleRemoveCustomOrg = (orgId: string, orgName: string) => {
    const nextCustom = customOrgs.filter((o) => o.id !== orgId)
    setCustomOrgs(nextCustom)
    localStorage.setItem('pictura_custom_organizations', JSON.stringify(nextCustom))
    if (activeOrgId === orgId) {
      setActiveOrgId('personal')
      localStorage.setItem('pictura_selected_org', 'personal')
    }
    toast.success(`Removed "${orgName}"`)
  }

  const handleUpdateName = async () => {
    if (!editableName.trim() || !developer || editableName.trim() === developer.name) return
    setSavingName(true)
    try {
      const token = localStorage.getItem('pictura_session')
      const res = await fetch('/api/developers/profile', {
        method: 'PATCH',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ name: editableName.trim() }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        toast.error(data.error || 'Failed to update name')
        return
      }
      toast.success('Profile updated')
      fetchDashboard()
    } catch {
      toast.error('Failed to update name')
    } finally {
      setSavingName(false)
    }
  }

  const handleLogout = () => {
    setLogoutModalOpen(true)
  }

  const executeLogout = async () => {
    setLoggingOut(true)
    try {
      const localToken = localStorage.getItem('pictura_session')
      const headers: HeadersInit = {}
      if (localToken) headers['Authorization'] = `Bearer ${localToken}`

      await fetch('/api/developers/auth/logout', {
        method: 'POST',
        headers,
        credentials: 'include',
      })
    } finally {
      localStorage.removeItem('pictura_session')
      localStorage.removeItem('pictura_developer')
      window.location.href = '/developers/login'
    }
  }

  const handleDeleteAccount = async () => {
    setDeletingAccount(true)
    try {
      const localToken = localStorage.getItem('pictura_session')
      const res = await fetch('/api/developers/profile', {
        method: 'DELETE',
        credentials: 'include',
        headers: {
          ...(localToken ? { Authorization: `Bearer ${localToken}` } : {}),
        },
      })

      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        toast.error(data.error || 'Failed to delete account')
        return
      }

      toast.success('Account deleted successfully')
      localStorage.removeItem('pictura_session')
      localStorage.removeItem('pictura_developer')
      localStorage.removeItem('pictura_pending_payment_url')
      window.location.href = '/developers/login'
    } catch {
      toast.error('Failed to delete account')
    } finally {
      setDeletingAccount(false)
      setShowDeleteAccountDialog(false)
    }
  }

  const handleCreateKey = async () => {
    const resolvedName =
      keyForm.name.trim() ||
      'Secret key'

    setCreatingKey(true)
    try {
      const localToken = localStorage.getItem('pictura_session')
      const headers: HeadersInit = { 'Content-Type': 'application/json' }
      if (localToken) headers['Authorization'] = `Bearer ${localToken}`

      const res = await fetch('/api/developers/api-keys', {
        method: 'POST',
        headers,
        credentials: 'include',
        body: JSON.stringify({
          name: resolvedName,
        }),
      })

      const data = await res.json()

      if (res.ok && data.key) {
        setNewlyCreatedKey(data.key)
        toast.success("API key created! Copy it now — it won't be shown again.")
        fetchDashboard()
      } else {
        toast.error(data.error || 'Failed to create API key')
      }
    } catch {
      toast.error('Failed to create API key')
    } finally {
      setCreatingKey(false)
    }
  }

  const handleDeleteKey = async () => {
    if (!keyToDelete) return

    setDeletingKey(true)
    try {
      const localToken = localStorage.getItem('pictura_session')
      const headers: HeadersInit = {}
      if (localToken) headers['Authorization'] = `Bearer ${localToken}`

      const res = await fetch(`/api/developers/api-keys?id=${keyToDelete.id}`, {
        method: 'DELETE',
        headers,
        credentials: 'include',
      })

      if (res.ok) {
        toast.success('API key deleted')
        fetchDashboard()
        setKeyToDelete(null)
      } else {
        const data = await res.json()
        toast.error(data.error || 'Failed to delete API key')
      }
    } catch {
      toast.error('Failed to delete API key')
    } finally {
      setDeletingKey(false)
    }
  }

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedKey(true)
      toast.success('Copied to clipboard')
      setTimeout(() => setCopiedKey(false), 1800)
    } catch {
      toast.error('Could not copy. Select and save the key manually.')
    }
  }

  const formatCurrency = (amount: number) => {
    const symbol = developer ? CURRENCY_SYMBOLS[developer.currency] || '$' : '$'
    return `${symbol}${amount.toFixed(2)}`
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    })
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <PicturaIcon size={20} />
          </span>
          <p className="text-sm text-muted-foreground">Loading Pictura Platform...</p>
        </div>
      </div>
    )
  }

  if (!developer) return null

  const activeKeysCount = developer.apiKeys.filter((k) => k.isActive).length
  const filteredApiKeys = filterApiKeys(developer.apiKeys, apiKeySearch)
  const avgDailyUsage = Math.max(
    0,
    Math.round(developer.usage.thisMonth / Math.max(new Date().getDate(), 1))
  )

  const navItems: Array<{
    id: ActiveTab
    label: string
    icon: typeof Home
    tag?: string
  }> = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'api-keys', label: 'API Keys', icon: KeyRound },
    { id: 'usage', label: 'Usage', icon: Activity },
    { id: 'billing', label: 'Billing', icon: CreditCard },
    { id: 'settings', label: 'Settings', icon: Settings },
  ]

  const orgDropdownPanel = (
    <div
      role="menu"
      aria-label="Local workspace labels"
      className="w-[260px] rounded-2xl border border-border bg-card p-2"
    >
      <p className="px-3 pt-1.5 pb-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
        Local workspace labels
      </p>
      <div className="space-y-0.5">
        {organizations.map((org) => {
          const isSelected = org.id === activeOrg.id
          return (
            <button
              key={org.id}
              type="button"
              role="menuitem"
              onClick={() => handleSelectOrg(org.id)}
              className={`w-full flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition-colors ${
                isSelected
                  ? 'bg-secondary font-semibold text-foreground'
                  : 'text-foreground hover:bg-secondary/50'
              }`}
            >
              <span className="flex h-4 w-4 flex-shrink-0 items-center justify-center text-foreground">
                {isSelected && <Check className="h-3.5 w-3.5" strokeWidth={2} />}
              </span>
              <span
                className={`flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                  org.accent === 'dark'
                    ? 'bg-foreground text-background'
                    : 'bg-primary text-primary-foreground'
                }`}
              >
                {org.initial}
              </span>
              <span className="text-sm truncate">{org.name}</span>
            </button>
          )
        })}
      </div>
      <div className="mt-1.5 border-t border-border pt-1.5">
        <button
          type="button"
          onClick={() => {
            setShowOrgPicker(false)
            setShowCreateOrgModal(true)
          }}
          className="w-full flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs font-medium text-muted-foreground hover:bg-secondary/60 hover:text-foreground transition-colors"
        >
          <span className="flex h-4 w-4 flex-shrink-0 items-center justify-center" />
          <span className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full border border-border bg-background text-foreground">
            <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
          </span>
          <span>Create local label</span>
        </button>
      </div>
    </div>
  )

  return (
    <div className="dev-dashboard min-h-screen bg-background text-foreground overflow-x-hidden">
      {/* Click-outside backdrop for anchored Organizations popover */}
      {showOrgPicker && (
        <button
          type="button"
          aria-label="Close workspace labels menu"
          onClick={() => setShowOrgPicker(false)}
          className="fixed inset-0 z-40 cursor-default bg-transparent"
        />
      )}

      {/* Mobile Header matching Reference Screenshot 1 */}
      <header className="lg:hidden sticky top-0 z-40 flex h-14 items-center justify-between border-b border-border/80 bg-secondary/45 px-4">
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowOrgPicker((prev) => !prev)}
            aria-expanded={showOrgPicker}
            className={`inline-flex items-center gap-2.5 rounded-full py-1 pl-1 pr-2.5 text-left transition-colors ${
              showOrgPicker ? 'bg-secondary' : 'hover:bg-secondary/70'
            }`}
            aria-label="Switch labelanization"
          >
            <span
              className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold ${
                activeOrg.accent === 'dark'
                  ? 'bg-foreground text-background'
                  : 'bg-primary text-primary-foreground'
              }`}
            >
              {activeOrg.initial}
            </span>
            <span className="text-sm font-medium text-foreground truncate max-w-[160px]">
              {activeOrg.name}
            </span>
            <ChevronsUpDown className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />
          </button>

          {showOrgPicker && (
            <div className="absolute left-0 top-12 z-50">{orgDropdownPanel}</div>
          )}
        </div>

        {/* Minimal two-bar menu trigger matching reference */}
        <button
          type="button"
          onClick={() => setSidebarOpen(true)}
          aria-label="Open platform menu"
          className="flex h-9 w-9 items-center justify-center rounded-xl text-foreground transition-colors hover:bg-secondary"
        >
          <span className="flex flex-col items-start gap-[5px]">
            <span className="block h-[2px] w-[18px] rounded-full bg-foreground" />
            <span className="block h-[2px] w-[12px] rounded-full bg-foreground" />
          </span>
        </button>
      </header>

      {/* Mobile Slide-Over Drawer matching Screenshot 5 */}
      {sidebarOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex flex-col bg-background">
          {/* Drawer top bar */}
          <div className="flex h-14 items-center justify-between border-b border-border bg-card px-4">
            <button
              type="button"
              onClick={() => {
                setSidebarOpen(false)
                setShowOrgPicker(true)
              }}
              className="inline-flex items-center gap-2.5"
            >
              <span
                className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold ${
                  activeOrg.accent === 'dark'
                    ? 'bg-foreground text-background'
                    : 'bg-primary text-primary-foreground'
                }`}
              >
                {activeOrg.initial}
              </span>
              <span className="text-sm font-medium text-foreground">{activeOrg.name}</span>
              <ChevronsUpDown className="h-3.5 w-3.5 text-muted-foreground" />
            </button>

            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close platform menu"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-background text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-4 py-4 flex flex-col gap-1">
            {navItems.map((item) => {
              const isActive = activeTab === item.id
              return (
                <button
                  key={item.id}
                  aria-current={isActive ? 'page' : undefined}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id)
                    setSidebarOpen(false)
                  }}
                  className={`w-full flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm transition-colors ${
                    isActive
                      ? 'bg-secondary font-semibold text-foreground'
                      : 'text-foreground/80 hover:bg-secondary/50'
                  }`}
                >
                  <item.icon className="h-4 w-4 text-foreground/80" strokeWidth={1.75} />
                  <span>{item.label}</span>
                </button>
              )
            })}

            <Link
              href="/developers/playground"
              prefetch={false}
              onClick={() => setSidebarOpen(false)}
              className="w-full flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm text-foreground/80 hover:bg-secondary/50 transition-colors"
            >
              <span className="flex items-center gap-3">
                <TerminalSquare className="h-4 w-4 text-foreground/80" strokeWidth={1.75} />
                <span>Playground</span>
              </span>
              <span className="rounded-md bg-primary/12 px-2 py-0.5 text-[11px] font-medium text-primary">
                New
              </span>
            </Link>

            {!dismissedCreditsPromo && (
              <div className="mt-4 rounded-2xl border border-border bg-card p-4">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-[15px] font-semibold text-foreground">Add credits</p>
                  <button
                    type="button"
                    onClick={() => setDismissedCreditsPromo(true)}
                    aria-label="Dismiss credits prompt"
                    className="text-muted-foreground hover:text-foreground"
                  >
                    <X className="h-4 w-4" strokeWidth={1.75} />
                  </button>
                </div>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                  Run your next API request by adding credits.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('billing')
                    setSidebarOpen(false)
                  }}
                  className="mt-3.5 inline-flex h-9 w-fit items-center justify-center rounded-full bg-foreground px-4 text-sm font-medium text-background transition-opacity hover:opacity-90"
                >
                  Go to Billing
                </button>
              </div>
            )}

            <div className="mt-4 pt-2 space-y-1">
              <Link
                href="/api-docs"
                prefetch={false}
                onClick={() => setSidebarOpen(false)}
                className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-[15px] text-foreground/85 hover:bg-secondary/50 transition-colors"
              >
                <BookOpenText className="h-[18px] w-[18px]" strokeWidth={1.75} />
                <span>Developer Docs</span>
              </Link>
              <Link
                href="/api-docs#quick-start"
                prefetch={false}
                onClick={() => setSidebarOpen(false)}
                className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-[15px] text-foreground/85 hover:bg-secondary/50 transition-colors"
              >
                <Code2 className="h-[18px] w-[18px]" strokeWidth={1.75} />
                <span>Cookbook</span>
              </Link>
              <Link
                href="/models"
                prefetch={false}
                onClick={() => setSidebarOpen(false)}
                className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-[15px] text-foreground/85 hover:bg-secondary/50 transition-colors"
              >
                <Users className="h-[18px] w-[18px]" strokeWidth={1.75} />
                <span>Community</span>
              </Link>
            </div>
          </div>

          <div className="bg-background px-4 pb-5 pt-2 space-y-4">
            <Link
              href="/developers/playground"
              prefetch={false}
              onClick={() => setSidebarOpen(false)}
              className="flex h-11 w-full items-center justify-center rounded-xl bg-foreground text-sm font-semibold text-background transition-opacity hover:opacity-90"
            >
              Start building
            </Link>

            <div className="flex items-center justify-between px-1">
              <button
                type="button"
                onClick={() => {
                  setSidebarOpen(false)
                  setShowOrgPicker(true)
                }}
                className="flex items-center gap-3 text-left min-w-0"
              >
                <span
                  className={`flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                    activeOrg.accent === 'dark'
                      ? 'bg-foreground text-background'
                      : 'bg-primary text-primary-foreground'
                  }`}
                >
                  {activeOrg.initial}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">{activeOrg.name}</p>
                  <p className="text-xs text-muted-foreground">Local workspace label</p>
                </div>
              </button>

              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-lg border border-border px-2.5 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
              >
                <LogOut className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>Sign out</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Desktop Two-Column Shell */}
      <div className="flex min-h-screen">
        {/* Desktop Sidebar matching Reference Screenshot 4 */}
        <aside className="hidden lg:flex w-[264px] flex-shrink-0 flex-col border-r border-border bg-card sticky top-0 h-screen z-40">
          {/* Top Org Switcher with anchored ORGANIZATIONS popover */}
          <div className="relative flex h-14 items-center justify-between border-b border-border px-3.5">
            <button
              type="button"
              onClick={() => setShowOrgPicker((prev) => !prev)}
              aria-expanded={showOrgPicker}
              className={`flex items-center gap-2.5 rounded-xl px-2 py-1.5 text-left transition-colors flex-1 min-w-0 ${
                showOrgPicker ? 'bg-secondary' : 'hover:bg-secondary/60'
              }`}
            >
              <span
                className={`flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                  activeOrg.accent === 'dark'
                    ? 'bg-foreground text-background'
                    : 'bg-primary text-primary-foreground'
                }`}
              >
                {activeOrg.initial}
              </span>
              <span className="text-sm font-semibold text-foreground truncate flex-1">
                {activeOrg.name}
              </span>
              <ChevronsUpDown className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0" strokeWidth={1.75} />
            </button>

            {showOrgPicker && (
              <div className="absolute left-3 top-14 z-50">{orgDropdownPanel}</div>
            )}
          </div>

          {/* Primary Nav */}
          <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-1">
            {navItems.map((item) => {
              const isActive = activeTab === item.id
              return (
                <button
                  key={item.id}
                  aria-current={isActive ? 'page' : undefined}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors ${
                    isActive
                      ? 'bg-secondary font-semibold text-foreground'
                      : 'text-muted-foreground hover:bg-secondary/50 hover:text-foreground'
                  }`}
                >
                  <item.icon className="h-4 w-4 flex-shrink-0" strokeWidth={1.75} />
                  <span>{item.label}</span>
                </button>
              )
            })}

            <Link
              href="/developers/playground"
              prefetch={false}
              className="w-full flex items-center justify-between rounded-xl px-3 py-2 text-sm text-muted-foreground hover:bg-secondary/50 hover:text-foreground transition-colors"
            >
              <span className="flex items-center gap-3">
                <TerminalSquare className="h-4 w-4 flex-shrink-0" strokeWidth={1.75} />
                <span>Playground</span>
              </span>
              <span className="rounded-md bg-primary/12 px-1.5 py-0.5 text-[10px] font-medium text-primary">
                New
              </span>
            </Link>

            {!dismissedCreditsPromo && (
              <div className="mt-5 rounded-2xl border border-border bg-background p-3.5">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-xs font-semibold text-foreground">Add credits</p>
                  <button
                    type="button"
                    onClick={() => setDismissedCreditsPromo(true)}
                    aria-label="Dismiss credits prompt"
                    className="text-muted-foreground hover:text-foreground"
                  >
                    <X className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </button>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  Run your next API request by adding credits.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('billing')}
                  className="mt-3 inline-flex h-8 w-fit items-center justify-center rounded-full bg-foreground px-4 text-xs font-medium text-background transition-opacity hover:opacity-90"
                >
                  Go to Billing
                </button>
              </div>
            )}

            <div className="pt-4 mt-4 border-t border-border space-y-1">
              <Link
                href="/api-docs"
                prefetch={false}
                className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-muted-foreground hover:bg-secondary/50 hover:text-foreground transition-colors"
              >
                <BookOpenText className="h-4 w-4 flex-shrink-0" strokeWidth={1.75} />
                <span>Developer Docs</span>
              </Link>
              <Link
                href="/models"
                prefetch={false}
                className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-muted-foreground hover:bg-secondary/50 hover:text-foreground transition-colors"
              >
                <Aperture className="h-4 w-4 flex-shrink-0" strokeWidth={1.75} />
                <span>Models</span>
              </Link>
              <Link
                href="/"
                prefetch={false}
                className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-muted-foreground hover:bg-secondary/50 hover:text-foreground transition-colors"
              >
                <PicturaIcon size={15} className="text-primary flex-shrink-0" />
                <span>Pictura Home</span>
              </Link>
            </div>
          </nav>

          {/* Bottom Action + Org Profile */}
          <div className="border-t border-border p-3 space-y-2.5">
            <Link
              href="/developers/playground"
              prefetch={false}
              className="flex h-9 w-full items-center justify-center rounded-lg bg-foreground text-xs font-semibold text-background transition-opacity hover:opacity-90"
            >
              Start building
            </Link>

            <div className="flex items-center justify-between gap-2 px-1 pt-1">
              <div className="min-w-0">
                <p className="text-xs font-medium text-foreground truncate">{developer.name}</p>
                <p className="text-[11px] text-muted-foreground truncate">{developer.email}</p>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                title="Sign out"
                aria-label="Sign out"
                className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg border border-border text-muted-foreground hover:text-foreground transition-colors"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </aside>

        {/* Main Workspace Content */}
        <main className="flex-1 min-w-0">
          <div className="mx-auto max-w-6xl px-4 py-6 sm:px-8 sm:py-9">
            {activeTab === 'home' && (
              <DeveloperOverview
                developer={developer}
                formattedBalance={formatCurrency(developer.creditsBalance)}
                onCreateKey={openCreateKeyModal}
                onManageKeys={() => setActiveTab('api-keys')}
                onAddCredits={() => setShowPricingModal(true)}
                checklistDismissed={dismissedGetStarted}
                onToggleChecklist={() => {
                  const next = !dismissedGetStarted
                  setDismissedGetStarted(next)
                  localStorage.setItem('pictura_platform_dismissed_get_started', String(next))
                }}
              />
            )}

            {/* API KEYS TAB (Matching Reference Screenshots 3 & 4) */}
            {activeTab === 'api-keys' && (
              <div className="space-y-6">
                {/* Top Header Row */}
                <div className="flex items-center justify-between gap-3 border-b border-border pb-4">
                  <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
                    API keys
                  </h1>
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setShowKeyActionsMenu((prev) => !prev)}
                      aria-label="API key actions"
                      aria-expanded={showKeyActionsMenu}
                      className="flex h-9 w-9 items-center justify-center rounded-xl text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
                    >
                      <MoreHorizontal className="h-5 w-5" />
                    </button>
                    {showKeyActionsMenu && (
                      <div className="absolute right-0 top-10 z-20 w-48 overflow-hidden rounded-xl border border-border bg-card py-1">
                        <button
                          type="button"
                          onClick={openCreateKeyModal}
                          className="w-full px-3.5 py-2 text-left text-xs font-medium text-foreground hover:bg-secondary/60"
                        >
                          Create new secret key
                        </button>
                        <Link
                          href="/api-docs"
                          prefetch={false}
                          onClick={() => setShowKeyActionsMenu(false)}
                          className="block w-full px-3.5 py-2 text-left text-xs text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
                        >
                          View API documentation
                        </Link>
                      </div>
                    )}
                  </div>
                </div>

                {/* Rounded Search Input + Circular '+' Button (Exact Reference Layout) */}
                <div className="flex items-center gap-2.5">
                  <div className="relative flex-1">
                    <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <input
                      type="search"
                      value={apiKeySearch}
                      onChange={(e) => setApiKeySearch(e.target.value)}
                      placeholder="Search..."
                      aria-label="Search API keys"
                      className="h-10 w-full rounded-full border border-border bg-card pl-10 pr-4 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary/60 focus:outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={openCreateKeyModal}
                    aria-label="Create new secret key"
                    className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full border border-border bg-card text-foreground transition-colors hover:border-foreground hover:bg-secondary/60"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>

                {/* Empty State or Key Table */}
                {filteredApiKeys.length === 0 ? (
                  <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-card py-20 px-6 text-center">
                    <span className="flex h-12 w-12 items-center justify-center rounded-xl border border-border bg-secondary/70 text-foreground mb-4">
                      <Lock className="h-5 w-5" />
                    </span>
                    <h2 className="text-base font-semibold text-foreground max-w-[260px] leading-snug">
                      {apiKeySearch.trim()
                        ? 'No matching API keys found'
                        : 'Create an API key to access the Pictura API'}
                    </h2>
                    {apiKeySearch.trim() ? (
                      <button
                        type="button"
                        onClick={() => setApiKeySearch('')}
                        className="mt-4 rounded-xl border border-border bg-background px-4 py-2 text-xs font-medium text-foreground hover:bg-secondary/60"
                      >
                        Clear search
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={openCreateKeyModal}
                        className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-foreground px-4 py-2 text-xs font-medium text-background transition-opacity hover:opacity-90"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>Create new secret key</span>
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="overflow-hidden rounded-2xl border border-border bg-card divide-y divide-border">
                    {filteredApiKeys.map((key) => (
                      <div
                        key={key.id}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 hover:bg-secondary/25 transition-colors"
                      >
                        <div className="flex items-start gap-3 min-w-0">
                          <span className="mt-0.5 flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl border border-border bg-secondary/70 text-foreground">
                            <KeyRound className="h-4 w-4" strokeWidth={1.75} />
                          </span>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="text-sm font-semibold text-foreground truncate">
                                {key.name}
                              </p>
                              {key.project && (
                                <span className="rounded-md border border-border bg-secondary/60 px-2 py-0.5 text-[11px] text-muted-foreground">
                                  {key.project}
                                </span>
                              )}
                              {key.permissions && (
                                <span className="text-[11px] text-muted-foreground">
                                  · {key.permissions}
                                </span>
                              )}
                            </div>
                            <code className="mt-0.5 block truncate font-mono text-xs text-muted-foreground">
                              {showSecretFor === key.id && key.secret_key
                                ? key.secret_key
                                : key.keyPreview}
                            </code>
                            <p className="mt-2 text-xs text-muted-foreground">
                              {key.isActive ? 'Active' : 'Inactive'} · {key.lastUsed ? `Last used ${formatDate(key.lastUsed)}` : 'Never used'}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center justify-between sm:justify-end gap-3 pl-12 sm:pl-0">
                          <span className="text-xs text-muted-foreground tabular-nums">
                            {key.requestsCount.toLocaleString()} requests
                          </span>
                          <div className="flex items-center gap-1">
                            {key.secret_key && (
                              <button
                                type="button"
                                onClick={() =>
                                  setShowSecretFor(showSecretFor === key.id ? null : key.id)
                                }
                                aria-label={showSecretFor === key.id ? 'Hide key' : 'Reveal key'}
                                className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
                              >
                                {showSecretFor === key.id ? (
                                  <EyeOff className="h-4 w-4" />
                                ) : (
                                  <Eye className="h-4 w-4" />
                                )}
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => copyToClipboard(key.secret_key || key.keyPreview)}
                              aria-label={`Copy masked prefix for ${key.name}`}
                              className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
                            >
                              <Copy className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setKeyToDelete(key)}
                              aria-label={`Delete ${key.name}`}
                              className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* USAGE TAB */}
            {activeTab === 'usage' && (
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h1 className="text-2xl font-semibold tracking-tight text-foreground">
                      Usage
                    </h1>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Track API volume across your models and active keys.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="rounded-2xl border border-border bg-card p-4">
                    <p className="text-xs text-muted-foreground">This Month</p>
                    <p className="mt-1 text-2xl font-semibold text-foreground tabular-nums">
                      {developer.usage.thisMonth.toLocaleString()}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-border bg-card p-4">
                    <p className="text-xs text-muted-foreground">Last Month</p>
                    <p className="mt-1 text-2xl font-semibold text-foreground tabular-nums">
                      {developer.usage.lastMonth.toLocaleString()}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-border bg-card p-4">
                    <p className="text-xs text-muted-foreground">All Time</p>
                    <p className="mt-1 text-2xl font-semibold text-foreground tabular-nums">
                      {developer.usage.totalRequests.toLocaleString()}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-border bg-card p-4">
                    <p className="text-xs text-muted-foreground">Avg / Day</p>
                    <p className="mt-1 text-2xl font-semibold text-foreground tabular-nums">
                      {avgDailyUsage.toLocaleString()}
                    </p>
                  </div>
                </div>

                <DeveloperActivityCard />

                <div className="overflow-hidden rounded-2xl border border-border bg-card">
                  <div className="border-b border-border px-5 py-3.5">
                    <h2 className="text-sm font-semibold text-foreground">Usage by API Key</h2>
                  </div>
                  {developer.apiKeys.length === 0 ? (
                    <p className="p-8 text-center text-xs text-muted-foreground">
                      No API keys created yet.
                    </p>
                  ) : (
                    <div className="divide-y divide-border">
                      {developer.apiKeys.map((key) => (
                        <div
                          key={key.id}
                          className="flex items-center justify-between px-5 py-3.5 text-sm"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <KeyRound className="h-4 w-4 text-primary flex-shrink-0" strokeWidth={1.75} />
                            <span className="font-medium text-foreground truncate">{key.name}</span>
                          </div>
                          <span className="text-xs text-muted-foreground tabular-nums">
                            {key.requestsCount.toLocaleString()} requests
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* BILLING TAB (Matching Reference Screenshots 1 & 8) */}
            {activeTab === 'billing' && (
              <div className="space-y-7">
                <div>
                  <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
                    Billing
                  </h1>

                  {/* Horizontal Underlined Sub-Tabs */}
                  <div
                    role="tablist"
                    aria-label="Billing sections"
                    className="mt-4 flex items-center gap-6 border-b border-border overflow-x-auto"
                  >
                    {(
                      [
                        { id: 'overview', label: 'Overview' },
                        { id: 'payment-methods', label: 'Payment methods' },
                        { id: 'billing-history', label: 'Billing history' },
                      ] as const
                    ).map((sub) => {
                      const isSelected = billingSubTab === sub.id
                      return (
                        <button
                          key={sub.id}
                          type="button"
                          role="tab"
                          aria-selected={isSelected}
                          onClick={() => setBillingSubTab(sub.id)}
                          className={`whitespace-nowrap pb-3 text-sm transition-colors border-b-2 -mb-px ${
                            isSelected
                              ? 'border-foreground font-semibold text-foreground'
                              : 'border-transparent text-muted-foreground hover:text-foreground'
                          }`}
                        >
                          {sub.label}
                        </button>
                      )
                    })}
                  </div>
                </div>

                {pendingPaymentUrl && (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-primary/40 bg-[#F6EFE4] dark:bg-primary/[0.08] p-4">
                    <div>
                      <p className="text-sm font-semibold text-foreground">Checkout pending</p>
                      <p className="text-xs text-muted-foreground">
                        Your previous Paystack checkout was not completed. Resume anytime.
                      </p>
                    </div>
                    <Button
                      onClick={() => {
                        window.location.href = pendingPaymentUrl
                      }}
                      className="rounded-xl bg-foreground text-background text-xs h-9 px-4"
                    >
                      Continue payment
                    </Button>
                  </div>
                )}

                {billingSubTab === 'overview' && (
                  <div className="space-y-8">
                    {/* Plan + Credit Remaining Block */}
                    <div className="space-y-4">
                      <h2 className="text-xl font-semibold tracking-tight text-foreground capitalize">
                        {developer.tier === 'free' ? 'Free tier' : `${developer.tier} plan`}
                      </h2>

                      <div>
                        <div className="flex items-center gap-1.5">
                          <p className="text-xs font-semibold text-foreground">
                            Credit remaining
                          </p>
                          <button
                            type="button"
                            onClick={() => setShowBillingCreditInfo((prev) => !prev)}
                            aria-label="About API credit balance"
                            aria-expanded={showBillingCreditInfo}
                            className="text-muted-foreground hover:text-foreground transition-colors"
                          >
                            <Info className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <p className="mt-1 text-4xl font-semibold tracking-tight text-foreground tabular-nums">
                          {formatCurrency(developer.creditsBalance)}
                        </p>
                        {showBillingCreditInfo && (
                          <p className="mt-2 max-w-md rounded-xl border border-border bg-card px-3 py-2 text-xs leading-relaxed text-muted-foreground">
                            Prepaid API credits are deducted per image, edit, upscale, and audio request and never expire.
                          </p>
                        )}
                      </div>

                      <div className="space-y-2.5 text-sm text-muted-foreground max-w-md">
                        <p>
                          API credits are separate from Pictura Studio.{' '}
                          <button
                            type="button"
                            onClick={() => setActiveTab('settings')}
                            className="underline underline-offset-2 text-foreground hover:text-primary transition-colors"
                          >
                            Manage your plan
                          </button>
                          .
                        </p>
                        <p>
                          Add payment details or top up prepaid credits to run production API workloads.
                        </p>
                      </div>

                      {/* Vertically stacked CTAs matching Reference Screenshots 6 & 10 */}
                      <div className="flex flex-col items-start gap-2.5 pt-1">
                        <button
                          type="button"
                          onClick={() => setShowPricingModal(true)}
                          className="inline-flex h-10 w-fit items-center justify-center rounded-xl bg-foreground px-4 text-sm font-medium text-background transition-opacity hover:opacity-90"
                        >
                          Add payment details
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveTab('usage')}
                          className="inline-flex h-10 w-fit items-center justify-center rounded-xl border border-border bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-secondary/60"
                        >
                          View usage and spend
                        </button>
                      </div>
                    </div>

                    {/* 5 Spacious Icon-List Billing Rows (Reference Screenshot 11 — 48px tiles, no trailing chevrons) */}
                    <div className="space-y-4 pt-4">
                      {[
                        {
                          id: 'payment-methods',
                          icon: CreditCard,
                          title: 'Payment methods',
                          description: 'Add or change payment method',
                          onClick: () => setBillingSubTab('payment-methods'),
                        },
                        {
                          id: 'billing-history',
                          icon: FileText,
                          title: 'Billing history',
                          description: 'View past and current invoices',
                          onClick: () => setBillingSubTab('billing-history'),
                        },
                        {
                          id: 'preferences',
                          icon: Settings,
                          title: 'Preferences',
                          description: 'Manage billing information',
                          onClick: () => setActiveTab('settings'),
                        },
                        {
                          id: 'usage-limits',
                          icon: SlidersHorizontal,
                          title: 'Local budget reminder',
                          description: `Browser-only budget (${formatCurrency(monthlySpendLimit)}/mo)`,
                          onClick: () => setShowUsageLimitsEditor((prev) => !prev),
                        },
                        {
                          id: 'pricing',
                          icon: BarChart2,
                          title: 'Pricing',
                          description: 'View pricing and FAQs',
                          onClick: () => setShowPricingModal(true),
                        },
                      ].map((row) => (
                        <button
                          key={row.id}
                          type="button"
                          onClick={row.onClick}
                          className="w-full flex items-center gap-4 rounded-xl py-1.5 px-1.5 -mx-1.5 text-left transition-colors hover:bg-secondary/45"
                        >
                          <span className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl border border-border bg-secondary/45 text-foreground">
                            <row.icon className="h-5 w-5" strokeWidth={1.75} />
                          </span>
                          <div className="min-w-0">
                            <p className="text-[15px] font-semibold text-foreground">{row.title}</p>
                            <p className="mt-0.5 text-sm text-muted-foreground truncate">
                              {row.description}
                            </p>
                          </div>
                        </button>
                      ))}
                    </div>

                    {/* Inline Interactive Monthly Usage Limits Editor */}
                    {showUsageLimitsEditor && (
                      <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <h3 className="text-sm font-semibold text-foreground">
                              Local budget reminder
                            </h3>
                            <p className="text-xs text-muted-foreground">
                              Saved only in this browser. This does not cap or block API usage.
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setShowUsageLimitsEditor(false)}
                            className="text-xs text-muted-foreground hover:text-foreground"
                          >
                            Close
                          </button>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          {[25, 50, 120, 250].map((cap) => (
                            <button
                              key={cap}
                              type="button"
                              onClick={() => {
                                setMonthlySpendLimit(cap)
                                localStorage.setItem('pictura_monthly_spend_limit', String(cap))
                                toast.success(`Local budget reminder saved: ${formatCurrency(cap)}`)
                              }}
                              className={`rounded-xl border px-3.5 py-1.5 text-xs font-medium tabular-nums transition-colors ${
                                monthlySpendLimit === cap
                                  ? 'border-foreground bg-foreground text-background'
                                  : 'border-border bg-background text-foreground hover:bg-secondary/60'
                              }`}
                            >
                              {formatCurrency(cap)} / mo
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {billingSubTab === 'payment-methods' && (
                  <div className="rounded-2xl border border-border bg-card p-6 space-y-4">
                    <div className="flex items-start gap-3.5">
                      <span className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl border border-border bg-secondary/60 text-foreground">
                        <CreditCard className="h-5 w-5" />
                      </span>
                      <div>
                        <h2 className="text-base font-semibold text-foreground">
                          Paystack Billing &amp; Cards
                        </h2>
                        <p className="mt-1 text-xs leading-relaxed text-muted-foreground max-w-lg">
                          Pictura processes prepaid credit purchases securely via Paystack using debit/credit cards, bank transfers, and local payment rails. No card details are stored on our servers.
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => setShowPricingModal(true)}
                        className="inline-flex h-9 w-fit items-center justify-center rounded-lg bg-foreground px-4 text-[13px] font-medium text-background transition-opacity hover:opacity-90"
                      >
                        Add payment details
                      </button>
                      <button
                        type="button"
                        onClick={() => setBillingSubTab('overview')}
                        className="inline-flex h-9 w-fit items-center justify-center rounded-lg border border-border bg-background px-4 text-[13px] font-medium text-foreground hover:bg-secondary/60"
                      >
                        Back to Overview
                      </button>
                    </div>
                  </div>
                )}

                {billingSubTab === 'billing-history' && (
                  <div className="overflow-hidden rounded-2xl border border-border bg-card">
                    <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
                      <h2 className="text-sm font-semibold text-foreground">
                        Invoices &amp; Credit History
                      </h2>
                      <span className="text-xs text-muted-foreground tabular-nums">
                        {developer.transactions?.length || 0} entries
                      </span>
                    </div>
                    {developer.transactions && developer.transactions.length > 0 ? (
                      <div className="divide-y divide-border">
                        {developer.transactions.map((tx) => (
                          <div
                            key={tx.id}
                            className="flex items-center justify-between px-5 py-3.5 text-sm"
                          >
                            <div className="min-w-0 pr-3">
                              <p className="font-medium text-foreground truncate">
                                {tx.description}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {formatDate(tx.createdAt)}
                              </p>
                            </div>
                            <div className="text-right flex-shrink-0 tabular-nums">
                              <p
                                className={`font-medium ${
                                  tx.amount > 0 ? 'text-primary' : 'text-muted-foreground'
                                }`}
                              >
                                {tx.amount > 0 ? '+' : ''}
                                {formatCurrency(tx.amount)}
                              </p>
                              <p className="text-[11px] text-muted-foreground">
                                Bal: {formatCurrency(tx.balanceAfter)}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="p-8 text-center text-xs text-muted-foreground">
                        No invoices or credit transactions recorded yet.
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* SETTINGS TAB */}
            {activeTab === 'settings' && (
              <div className="space-y-6">
                <div>
                  <h1 className="text-2xl font-semibold tracking-tight text-foreground">
                    Settings
                  </h1>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Manage your developer profile and browser preferences.
                  </p>
                </div>

                <div className="rounded-2xl border border-border bg-card p-5 space-y-5">
                  <div className="flex items-center justify-between gap-3 border-b border-border pb-4">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <span className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground text-lg font-semibold">
                        {(developer.name || developer.email || 'D').charAt(0).toUpperCase()}
                      </span>
                      <div className="min-w-0">
                        <p className="text-base font-semibold text-foreground truncate">
                          {developer.name}
                        </p>
                        <p className="text-xs text-muted-foreground truncate">{developer.email}</p>
                      </div>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setShowOrgPicker(true)}
                      className="rounded-full text-xs"
                    >
                      Switch label
                    </Button>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <Label htmlFor="profile-name" className="text-xs text-muted-foreground">
                        Display Name
                      </Label>
                      <Input
                        id="profile-name"
                        value={editableName}
                        onChange={(e) => setEditableName(e.target.value)}
                        className="mt-1.5 rounded-xl bg-background border-border"
                      />
                    </div>
                    <div>
                      <Label htmlFor="profile-email" className="text-xs text-muted-foreground">
                        Email Address
                      </Label>
                      <Input
                        id="profile-email"
                        value={developer.email}
                        disabled
                        className="mt-1.5 rounded-xl bg-secondary/40 border-border"
                      />
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-3">
                    <div>
                      <Label className="text-xs text-muted-foreground">Created</Label>
                      <Input
                        value={formatDate(developer.createdAt)}
                        disabled
                        className="mt-1.5 rounded-xl bg-secondary/40 border-border"
                      />
                    </div>
                    <div>
                      <Label className="text-xs text-muted-foreground">Currency</Label>
                      <Input
                        value={developer.currency}
                        disabled
                        className="mt-1.5 rounded-xl bg-secondary/40 border-border"
                      />
                    </div>
                    <div>
                      <Label className="text-xs text-muted-foreground">Credits Balance</Label>
                      <Input
                        value={formatCurrency(developer.creditsBalance)}
                        disabled
                        className="mt-1.5 rounded-xl bg-secondary/40 border-border font-mono"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end pt-2">
                    <Button
                      onClick={handleUpdateName}
                      disabled={
                        savingName ||
                        !editableName.trim() ||
                        editableName.trim() === developer.name
                      }
                      className="rounded-full bg-primary text-primary-foreground hover:opacity-90 h-9 px-5 text-xs font-semibold"
                    >
                      {savingName ? 'Saving...' : 'Save changes'}
                    </Button>
                  </div>
                </div>

                {/* Organizations Management Card */}
                <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-4">
                    <div>
                      <h2 className="text-base font-semibold text-foreground">Local workspace labels</h2>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        Labels are saved on this browser only. They do not isolate keys, usage or billing.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowCreateOrgModal(true)}
                      className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-foreground px-4 text-xs font-medium text-background hover:opacity-90 transition-opacity self-start sm:self-auto"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Create local label</span>
                    </button>
                  </div>

                  <div className="divide-y divide-border rounded-xl border border-border bg-background overflow-hidden">
                    {organizations.map((org) => {
                      const isCurrent = org.id === activeOrg.id
                      return (
                        <div
                          key={org.id}
                          className="flex items-center justify-between gap-3 px-4 py-3"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span
                              className={`flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                                org.accent === 'dark'
                                  ? 'bg-foreground text-background'
                                  : 'bg-primary text-primary-foreground'
                              }`}
                            >
                              {org.initial}
                            </span>
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-foreground truncate">
                                {org.name}
                                {isCurrent && (
                                  <span className="ml-2 text-xs font-normal text-primary">· Active</span>
                                )}
                              </p>
                              <p className="text-xs text-muted-foreground">{org.role}</p>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 flex-shrink-0">
                            {!isCurrent && (
                              <button
                                type="button"
                                onClick={() => handleSelectOrg(org.id)}
                                className="rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground hover:bg-secondary/60"
                              >
                                Switch
                              </button>
                            )}
                            {org.isCustom && (
                              <button
                                type="button"
                                onClick={() => handleRemoveCustomOrg(org.id, org.name)}
                                aria-label={`Remove ${org.name}`}
                                className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>

                {/* Danger Zone */}
                <div className="rounded-2xl border border-destructive/30 bg-card p-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-semibold text-destructive">Delete account</h3>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        Permanently revoke all API keys and delete your developer workspace.
                      </p>
                    </div>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => setShowDeleteAccountDialog(true)}
                      className="rounded-full text-xs shrink-0"
                    >
                      Delete account
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </main>
      </div>

      {/* Create Organization Dialog */}
      <Dialog open={showCreateOrgModal} onOpenChange={setShowCreateOrgModal}>
        <DialogContent className="sm:max-w-[420px] rounded-2xl border border-border bg-card p-6">
          <DialogHeader className="text-left">
            <DialogTitle className="text-lg font-semibold text-foreground">
              Create local label
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Organize API keys, usage, and team workflows under a dedicated workspace.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div>
              <Label htmlFor="dash-org-name" className="text-xs font-semibold text-foreground">
                Local label name
              </Label>
              <Input
                id="dash-org-name"
                value={newOrgName}
                onChange={(e) => setNewOrgName(e.target.value)}
                placeholder="e.g., Acme Creative Studio"
                className="mt-1.5 h-10 rounded-xl border-border bg-background text-sm"
              />
            </div>
            <div>
              <Label htmlFor="dash-org-role" className="text-xs font-semibold text-foreground">
                Workspace type
              </Label>
              <select
                id="dash-org-role"
                value={newOrgRole}
                onChange={(e) => setNewOrgRole(e.target.value)}
                className="mt-1.5 flex h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
              >
                <option value="API organization">API organization</option>
                <option value="Studio team">Studio team</option>
                <option value="Production workspace">Production workspace</option>
                <option value="Enterprise">Enterprise</option>
              </select>
            </div>
            <div>
              <Label className="text-xs font-semibold text-foreground">Badge style</Label>
              <div className="mt-1.5 inline-flex rounded-xl border border-border bg-secondary/70 p-1">
                <button
                  type="button"
                  onClick={() => setNewOrgAccent('dark')}
                  className={`rounded-lg px-3 py-1 text-xs font-medium transition-colors ${
                    newOrgAccent === 'dark'
                      ? 'bg-card text-foreground border border-border'
                      : 'text-muted-foreground border border-transparent'
                  }`}
                >
                  Espresso
                </button>
                <button
                  type="button"
                  onClick={() => setNewOrgAccent('primary')}
                  className={`rounded-lg px-3 py-1 text-xs font-medium transition-colors ${
                    newOrgAccent === 'primary'
                      ? 'bg-card text-foreground border border-border'
                      : 'text-muted-foreground border border-transparent'
                  }`}
                >
                  Terracotta
                </button>
              </div>
            </div>
          </div>
          <DialogFooter className="flex flex-row justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowCreateOrgModal(false)}
              className="rounded-xl border-border"
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleCreateOrganization}
              className="rounded-xl bg-foreground text-background hover:opacity-90"
            >
              Create local label
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Create API Key Dialog (Matching Reference Screenshot 3) */}
      <CreateApiKeyModal
        open={showCreateKey}
        onOpenChange={setShowCreateKey}
        form={keyForm}
        onFormChange={setKeyForm}
        creating={creatingKey}
        newlyCreatedKey={newlyCreatedKey}
        copiedKey={copiedKey}
        onCopyKey={copyToClipboard}
        onSubmit={handleCreateKey}
        onDone={() => {
          setShowCreateKey(false)
          setNewlyCreatedKey(null)
        }}
      />

      {/* Delete Key Dialog */}
      <Dialog open={!!keyToDelete} onOpenChange={() => setKeyToDelete(null)}>
        <DialogContent className="rounded-2xl border border-border bg-card">
          <DialogHeader>
            <DialogTitle>Delete API key</DialogTitle>
            <DialogDescription>
              Revoke &ldquo;{keyToDelete?.name}&rdquo;? Any applications using this key will immediately stop authenticating.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setKeyToDelete(null)}
              className="rounded-full"
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDeleteKey}
              disabled={deletingKey}
              className="rounded-full"
            >
              {deletingKey && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
              Delete key
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Account Dialog */}
      <Dialog open={showDeleteAccountDialog} onOpenChange={setShowDeleteAccountDialog}>
        <DialogContent className="rounded-2xl border border-border bg-card">
          <DialogHeader>
            <DialogTitle>Delete developer account</DialogTitle>
            <DialogDescription>
              This permanently revokes all API keys, signs out active sessions, and removes your developer profile.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowDeleteAccountDialog(false)}
              disabled={deletingAccount}
              className="rounded-full"
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDeleteAccount}
              disabled={deletingAccount}
              className="rounded-full"
            >
              {deletingAccount && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
              Delete account
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Payment Details Sheet (Reference Screenshot 2 Layout — clean flat sheet) */}
      <Dialog open={showPricingModal} onOpenChange={setShowPricingModal}>
        <DialogContent className="w-[calc(100%-1.5rem)] max-w-[460px] rounded-3xl sm:rounded-2xl border border-border bg-card p-6 sm:p-7">
          <DialogHeader className="text-left space-y-2">
            <DialogTitle className="text-[22px] font-semibold tracking-tight text-foreground">
              Add payment details
            </DialogTitle>
            <DialogDescription className="text-sm leading-relaxed text-muted-foreground">
              Choose a prepaid credit bundle to fund your Pictura API workspace via Paystack. Credits never expire and billing can be updated anytime.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2.5 py-2 max-h-[48vh] overflow-y-auto">
            {[
              { name: 'Starter', credits: 1000, price: 500, popular: false },
              { name: 'Growth', credits: 5000, price: 2000, popular: true },
              { name: 'Pro', credits: 15000, price: 5000, popular: false },
              { name: 'Business', credits: 50000, price: 15000, popular: false },
              { name: 'Enterprise', credits: 150000, price: 40000, popular: false },
            ].map((plan) => {
              const isSelected = selectedPlan?.name === plan.name
              return (
                <button
                  key={plan.name}
                  type="button"
                  onClick={() => setSelectedPlan(plan)}
                  className={`w-full flex items-center justify-between px-4 py-3.5 rounded-xl border text-left transition-colors ${
                    isSelected
                      ? 'border-foreground bg-secondary/80'
                      : 'border-transparent bg-secondary/50 hover:bg-secondary/75'
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-foreground">{plan.name}</span>
                      {plan.popular && (
                        <span className="text-[11px] font-medium text-primary">· Popular</span>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground tabular-nums">
                      {plan.credits.toLocaleString()} credits
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-foreground tabular-nums">
                      {CURRENCY_SYMBOLS[developer.currency] || '₦'}
                      {plan.price.toLocaleString()}
                    </span>
                    {isSelected && <Check className="h-4 w-4 text-foreground" strokeWidth={2} />}
                  </div>
                </button>
              )
            })}
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setShowPricingModal(false)}
              className="inline-flex h-10 items-center justify-center rounded-xl bg-secondary px-4 text-sm font-medium text-foreground hover:bg-secondary/80 transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={async () => {
                if (!selectedPlan || !developer) return
                setProcessingPayment(true)
                try {
                  const res = await fetch('/api/paystack/initialize', {
                    method: 'POST',
                    headers: {
                      'Content-Type': 'application/json',
                      Authorization: `Bearer ${localStorage.getItem('pictura_session')}`,
                    },
                    credentials: 'include',
                    body: JSON.stringify({
                      amount: selectedPlan.price,
                      planName: selectedPlan.name,
                      email: developer.email,
                      name: developer.name,
                    }),
                  })
                  const data = await res.json()
                  if (data.success && data.authorizationUrl) {
                    localStorage.setItem('pictura_pending_payment_url', data.authorizationUrl)
                    setPendingPaymentUrl(data.authorizationUrl)
                    window.location.href = data.authorizationUrl
                  } else {
                    toast.error(data.error || 'Payment initialization failed')
                  }
                } catch {
                  toast.error('Payment initialization failed')
                } finally {
                  setProcessingPayment(false)
                }
              }}
              disabled={!selectedPlan || processingPayment}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-foreground px-5 text-sm font-medium text-background hover:opacity-90 transition-opacity disabled:opacity-50"
            >
              {processingPayment ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Processing...
                </>
              ) : (
                'Continue'
              )}
            </button>
          </div>
        </DialogContent>
      </Dialog>

      <LogoutModal
        open={logoutModalOpen}
        onCancel={() => setLogoutModalOpen(false)}
        onConfirm={executeLogout}
        loading={loggingOut}
      />
    </div>
  )
}
