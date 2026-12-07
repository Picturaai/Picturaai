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
import {
  Home,
  KeyRound,
  Plus,
  Copy,
  Check,
  Trash2,
  CreditCard,
  BarChart3,
  Settings,
  LogOut,
  BookOpenText,
  Code2,
  ChevronRight,
  ChevronsUpDown,
  Loader2,
  X,
  Activity,
  ArrowUpRight,
  Shield,
  Lock,
  CircleDollarSign,
  Blocks,
  AlertTriangle,
  Eye,
  EyeOff,
  TerminalSquare,
  Layers,
  Search,
  MoreHorizontal,
  ReceiptText,
  SlidersHorizontal,
  Gauge,
  Tag,
  Info,
  AudioLines,
} from 'lucide-react'
import { PicturaIcon } from '@/components/pictura/pictura-logo'
import { DeveloperActivityCard } from '@/components/pictura/developer-activity-card'
import { QuickstartCodeBlock } from '@/components/pictura/quickstart-code-block'
import {
  CreateApiKeyModal,
  type CreateKeyFormState,
} from '@/components/pictura/create-api-key-modal'
import {
  computeTimeframeMetrics,
  computeOnboardingStatus,
  filterApiKeys,
  createOrganizationRecord,
  type TimeframeKey,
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

const PLATFORM_UPDATES = [
  {
    id: 'pi-1-5-turbo',
    date: '18 days ago',
    title: 'Pictura pi-1.5 Turbo & REST API v1',
    description:
      'Use pi-1.5-turbo for studio photorealism, fast 1024px–2048px generation, and deterministic style control.',
    icon: Blocks,
  },
  {
    id: 'picturasound-v1',
    date: 'last month',
    title: 'PicturaSound v1 Text-to-Audio',
    description:
      'Compose stereo vocal and instrumental tracks directly from a prompt with 48 kHz mastering.',
    icon: AudioLines,
  },
  {
    id: 'batch-upscale-api',
    date: 'last month',
    title: 'Batch & 4x Upscale API',
    description:
      'Generate multi-variation sets, remove backgrounds, and upscale assets up to 4x in a single pipeline.',
    icon: Layers,
  },
  {
    id: 'pictura-captcha',
    date: '2 months ago',
    title: 'PicturaCAPTCHA v5',
    description:
      'Protect forms and developer endpoints with zero tracking cookies and instant site keys.',
    icon: Shield,
  },
]

const RECOMMENDED_MODELS = [
  {
    id: 'pi-1.5-turbo',
    badgeTop: '1.5',
    badgeBottom: 'turbo',
    name: 'Pictura pi-1.5 Turbo',
    description:
      'Our most capable model for photorealism, studio lighting, and production design systems from start to finish.',
    tag: 'New',
    featured: true,
  },
  {
    id: 'picturasound-v1',
    badgeTop: 'snd',
    badgeBottom: 'beta',
    name: 'PicturaSound v1',
    description:
      'Now in Beta: compose full-arrangement vocals, Afrobeats, Amapiano, Highlife, and stereo instrumentals from a single prompt.',
    tag: 'Beta',
    featured: false,
  },
  {
    id: 'pi-1.0',
    badgeTop: '1.0',
    badgeBottom: 'base',
    name: 'Pictura pi-1.0',
    description:
      'Our go-to foundational model for everyday generation, artistic styles, and reliable prompt adherence at scale.',
    tag: 'Active',
    featured: false,
  },
  {
    id: 'qwen-image-2.0-pro',
    badgeTop: '2.0',
    badgeBottom: 'pro',
    name: 'Qwen Image 2.0 Pro',
    description:
      'High-detail visual reasoning model tuned for crisp typography, product shots, and architectural precision.',
    tag: 'New',
    featured: false,
  },
]

const SANDBOX_DEVELOPER: Developer = {
  id: 'preview-workspace',
  email: 'developer@picturaai.sbs',
  name: 'Personal',
  creditsBalance: 2.0,
  currency: 'USD',
  tier: 'free',
  createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 14).toISOString(),
  lastLogin: new Date().toISOString(),
  apiKeys: [
    {
      id: 'preview-key-1',
      name: 'Production Web App',
      keyPreview: 'pic_live_8a9f••••••••••••••••',
      secret_key: null,
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 6).toISOString(),
      lastUsed: new Date(Date.now() - 1000 * 60 * 42).toISOString(),
      requestsCount: 148,
      isActive: true,
      project: 'Default project',
      permissions: 'All',
      ownedBy: 'You',
    },
  ],
  usage: {
    thisMonth: 148,
    lastMonth: 92,
    totalRequests: 240,
  },
  transactions: [
    {
      id: 'tx-welcome',
      type: 'signup_bonus',
      amount: 2.0,
      description: 'Welcome developer starter credits',
      balanceAfter: 2.0,
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 14).toISOString(),
    },
  ],
}

type ActiveTab = 'home' | 'api-keys' | 'usage' | 'billing' | 'settings'
type BillingSubTab = 'overview' | 'payment-methods' | 'billing-history'

const DEFAULT_KEY_FORM: CreateKeyFormState = {
  ownedBy: 'user',
  name: '',
  project: 'Default project',
  expiration: 'Never',
  permissions: 'all',
}

function UsageSparkline({ series }: { series: number[] }) {
  const width = 480
  const height = 64
  const padX = 8
  const padY = 12
  const maxVal = Math.max(...series, 1)
  const isFlat = series.every((v) => v === 0)

  const coords = series.map((val, idx) => {
    const x =
      series.length <= 1
        ? width - padX
        : padX + (idx / (series.length - 1)) * (width - padX * 2)
    const y = isFlat
      ? height - padY
      : height - padY - (val / maxVal) * (height - padY * 2)
    return { x, y }
  })

  const pathD = coords
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(' ')

  const last = coords[coords.length - 1] || { x: width - padX, y: height - padY }

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="w-full h-14 overflow-visible"
      role="img"
      aria-label="API requests trend"
    >
      <line
        x1={padX}
        y1={height - padY}
        x2={width - padX}
        y2={height - padY}
        stroke="var(--border)"
        strokeWidth="1"
      />
      <path
        d={pathD}
        fill="none"
        stroke="var(--primary)"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle
        cx={last.x}
        cy={last.y}
        r="4"
        fill="var(--card)"
        stroke="var(--primary)"
        strokeWidth="2"
      />
    </svg>
  )
}

export default function DeveloperDashboard() {
  const [developer, setDeveloper] = useState<Developer | null>(null)
  const [isPreviewMode, setIsPreviewMode] = useState(false)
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
  const [timeframe, setTimeframe] = useState<TimeframeKey>('7d')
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
        id: 'imoogle-labs',
        name: 'Imoogle Labs',
        initial: 'I',
        role: 'API organization',
        accent: 'dark',
      },
      {
        id: 'personal',
        name: personalName === 'Imoogle Labs' ? 'Personal' : 'Personal',
        initial: personalName.charAt(0).toUpperCase() || 'P',
        role: 'API organization',
        accent: 'primary',
      },
    ]
    return [...defaults, ...customOrgs]
  }, [developer?.name, customOrgs])

  const activeOrg =
    organizations.find((o) => o.id === activeOrgId) || organizations[1]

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

      // Pre-check session cleanly (returns 200) so unauthenticated preview mode avoids 401 console errors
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
        setIsPreviewMode(true)
        setDeveloper(SANDBOX_DEVELOPER)
        const savedOrg = localStorage.getItem('pictura_selected_org')
        if (savedOrg) {
          setActiveOrgId(savedOrg)
        }
        return
      }

      const res = await fetch('/api/developers/dashboard', {
        credentials: 'include',
        headers,
      })

      if (!res.ok) {
        if (res.status === 401) {
          localStorage.removeItem('pictura_session')
          localStorage.removeItem('pictura_developer')
          setIsPreviewMode(true)
          setDeveloper(SANDBOX_DEVELOPER)
          const savedOrg = localStorage.getItem('pictura_selected_org')
          if (savedOrg) {
            setActiveOrgId(savedOrg)
          }
          return
        }
        const errorData = await res.json().catch(() => ({}))
        toast.error(errorData.error || 'Failed to load developer platform')
        setIsPreviewMode(true)
        setDeveloper(SANDBOX_DEVELOPER)
        return
      }

      const data = await res.json()
      setIsPreviewMode(false)
      setDeveloper(data)
    } catch {
      setIsPreviewMode(true)
      setDeveloper(SANDBOX_DEVELOPER)
    } finally {
      setLoading(false)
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

    const paymentState = new URLSearchParams(window.location.search).get('payment')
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
      toast.success(`Switched to ${chosen.name}`)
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
    toast.success(`Created organization "${result.organization.name}"`)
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
    if (isPreviewMode) {
      setDeveloper({ ...developer, name: editableName.trim() })
      toast.success('Profile updated in workspace preview')
      return
    }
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

  const handleLogout = async () => {
    if (isPreviewMode) {
      window.location.href = '/developers/login'
      return
    }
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
    if (isPreviewMode) {
      toast.info('Sign in to manage a live developer account')
      setShowDeleteAccountDialog(false)
      return
    }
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
      (keyForm.ownedBy === 'service_account' ? 'Service account key' : 'Secret key')

    const permissionLabel =
      keyForm.permissions === 'all'
        ? 'All'
        : keyForm.permissions === 'restricted'
          ? 'Restricted'
          : 'Read only'

    if (isPreviewMode && developer) {
      const previewSecret = `pic_live_${Math.random().toString(36).slice(2, 10)}${Math.random().toString(36).slice(2, 10)}`
      const created: ApiKey = {
        id: `preview-${Date.now()}`,
        name: resolvedName,
        keyPreview: `${previewSecret.slice(0, 12)}••••••••••••••••`,
        secret_key: previewSecret,
        createdAt: new Date().toISOString(),
        lastUsed: null,
        requestsCount: 0,
        isActive: true,
        project: keyForm.project,
        permissions: permissionLabel,
        ownedBy: keyForm.ownedBy === 'service_account' ? 'Service account' : 'You',
        expiration: keyForm.expiration,
      }
      setDeveloper({ ...developer, apiKeys: [created, ...developer.apiKeys] })
      setNewlyCreatedKey(previewSecret)
      toast.success('Secret key created in workspace preview.')
      return
    }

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
          project: keyForm.project,
          ownedBy: keyForm.ownedBy,
          expiration: keyForm.expiration,
          permissions: keyForm.permissions,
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

    if (isPreviewMode && developer) {
      setDeveloper({
        ...developer,
        apiKeys: developer.apiKeys.filter((k) => k.id !== keyToDelete.id),
      })
      toast.success('API key removed')
      setKeyToDelete(null)
      return
    }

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

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text)
    setCopiedKey(true)
    toast.success('Copied to clipboard')
    setTimeout(() => setCopiedKey(false), 1800)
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
  const timeframeMetrics = computeTimeframeMetrics(developer.usage, timeframe)
  const onboardingStatus = computeOnboardingStatus({
    apiKeyCount: activeKeysCount,
    totalRequests: developer.usage.totalRequests,
    creditsBalance: developer.creditsBalance,
  })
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

  // Organization Picker screen (matching Screenshot 3)
  if (showOrgPicker) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <header className="border-b border-border/60 bg-background">
          <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-5">
            <Link href="/" prefetch={false} className="inline-flex items-center gap-2.5 text-foreground">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <PicturaIcon size={15} />
              </span>
              <span className="text-[15px] font-semibold tracking-tight">
                Pictura <span className="font-normal text-muted-foreground">Platform</span>
              </span>
            </Link>
            <button
              type="button"
              onClick={() => setShowOrgPicker(false)}
              className="text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
            >
              Back to Console
            </button>
          </div>
        </header>

        <main className="flex-1 flex items-center justify-center px-5 py-12">
          <div className="w-full max-w-[440px]">
            <div className="text-center">
              <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-foreground text-balance">
                Choose an organization
              </h1>
              <p className="mt-3 text-sm text-muted-foreground">
                Choose the API organization you want to continue with.
              </p>
            </div>

            <div className="mt-8 overflow-hidden rounded-2xl border border-border bg-card divide-y divide-border">
              {organizations.map((org) => {
                const isSelected = org.id === activeOrg.id
                return (
                  <button
                    key={org.id}
                    type="button"
                    onClick={() => handleSelectOrg(org.id)}
                    className="w-full flex items-center justify-between gap-3 px-4 py-4 text-left transition-colors hover:bg-secondary/50"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <span
                        className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full text-sm font-semibold ${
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
                          {isSelected && (
                            <span className="ml-2 text-xs font-normal text-primary">· Current</span>
                          )}
                        </p>
                        <p className="text-xs text-muted-foreground">{org.role}</p>
                      </div>
                    </div>
                    <ChevronRight className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                  </button>
                )
              })}
            </div>

            <button
              type="button"
              onClick={() => setShowCreateOrgModal(true)}
              className="mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-full bg-foreground text-sm font-medium text-background transition-opacity hover:opacity-90"
            >
              <Plus className="h-4 w-4" />
              <span>Create organization</span>
            </button>

            <div className="relative my-6">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-border" />
              </div>
              <div className="relative flex justify-center text-xs uppercase tracking-wider">
                <span className="bg-background px-3 text-muted-foreground">OR</span>
              </div>
            </div>

            <Link
              href="/developers/login"
              prefetch={false}
              className="flex h-11 w-full items-center justify-center rounded-full border border-border bg-card text-sm font-medium text-foreground transition-colors hover:bg-secondary/60"
            >
              Use another account
            </Link>
          </div>
        </main>

        {/* Create Organization Modal accessible from Org Picker */}
        <Dialog open={showCreateOrgModal} onOpenChange={setShowCreateOrgModal}>
          <DialogContent className="sm:max-w-[420px] rounded-2xl border border-border bg-card p-6">
            <DialogHeader className="text-left">
              <DialogTitle className="text-lg font-semibold text-foreground">
                Create organization
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Organize API keys, usage, and team workflows under a dedicated workspace.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-2">
              <div>
                <Label htmlFor="picker-org-name" className="text-xs font-semibold text-foreground">
                  Organization name
                </Label>
                <Input
                  id="picker-org-name"
                  value={newOrgName}
                  onChange={(e) => setNewOrgName(e.target.value)}
                  placeholder="e.g., Acme Creative Studio"
                  className="mt-1.5 h-10 rounded-xl border-border bg-background text-sm"
                />
              </div>
              <div>
                <Label htmlFor="picker-org-role" className="text-xs font-semibold text-foreground">
                  Workspace type
                </Label>
                <select
                  id="picker-org-role"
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
                Create organization
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background text-foreground overflow-x-hidden">
      {/* Mobile Header matching Screenshot 1 & 5 */}
      <header className="lg:hidden sticky top-0 z-40 flex h-14 items-center justify-between border-b border-border bg-card px-4">
        <button
          type="button"
          onClick={() => setShowOrgPicker(true)}
          className="inline-flex items-center gap-2.5 rounded-full py-1 pr-2 text-left transition-colors hover:bg-secondary/60"
          aria-label="Switch organization"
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
          <ChevronsUpDown className="h-3.5 w-3.5 text-muted-foreground" />
        </button>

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
                  <p className="text-sm font-semibold text-foreground">Add credits</p>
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
                  Run your next API request by adding credits to your balance.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('billing')
                    setSidebarOpen(false)
                  }}
                  className="mt-3 inline-flex h-8 w-fit items-center justify-center rounded-lg bg-foreground px-3.5 text-xs font-medium text-background transition-opacity hover:opacity-90"
                >
                  Go to Billing
                </button>
              </div>
            )}

            <div className="mt-4 border-t border-border pt-3 space-y-1">
              <Link
                href="/api-docs"
                prefetch={false}
                onClick={() => setSidebarOpen(false)}
                className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm text-foreground/80 hover:bg-secondary/50 transition-colors"
              >
                <BookOpenText className="h-4 w-4" strokeWidth={1.75} />
                <span>Developer Docs</span>
              </Link>
              <Link
                href="/api-docs#quick-start"
                prefetch={false}
                onClick={() => setSidebarOpen(false)}
                className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm text-foreground/80 hover:bg-secondary/50 transition-colors"
              >
                <Code2 className="h-4 w-4" strokeWidth={1.75} />
                <span>Cookbook</span>
              </Link>
              <Link
                href="/models"
                prefetch={false}
                onClick={() => setSidebarOpen(false)}
                className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm text-foreground/80 hover:bg-secondary/50 transition-colors"
              >
                <Layers className="h-4 w-4" strokeWidth={1.75} />
                <span>Models</span>
              </Link>
            </div>
          </div>

          <div className="border-t border-border bg-card p-4 space-y-3">
            <Link
              href="/developers/playground"
              prefetch={false}
              onClick={() => setSidebarOpen(false)}
              className="flex h-9 w-full items-center justify-center rounded-lg bg-foreground text-[13px] font-medium text-background transition-opacity hover:opacity-90"
            >
              Start building
            </Link>

            <div className="flex items-center justify-between pt-1">
              <button
                type="button"
                onClick={() => {
                  setSidebarOpen(false)
                  setShowOrgPicker(true)
                }}
                className="flex items-center gap-2.5 text-left min-w-0"
              >
                <span
                  className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                    activeOrg.accent === 'dark'
                      ? 'bg-foreground text-background'
                      : 'bg-primary text-primary-foreground'
                  }`}
                >
                  {activeOrg.initial}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">{activeOrg.name}</p>
                  <p className="text-[11px] text-muted-foreground">Organization</p>
                </div>
              </button>

              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-lg border border-border px-2.5 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>{isPreviewMode ? 'Sign in' : 'Sign out'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Desktop Two-Column Shell */}
      <div className="flex min-h-screen">
        {/* Desktop Sidebar matching Screenshot 5 */}
        <aside className="hidden lg:flex w-[264px] flex-shrink-0 flex-col border-r border-border bg-card sticky top-0 h-screen">
          {/* Top Org Switcher */}
          <div className="flex h-14 items-center justify-between border-b border-border px-3.5">
            <button
              type="button"
              onClick={() => setShowOrgPicker(true)}
              className="flex items-center gap-2.5 rounded-xl px-2 py-1.5 text-left transition-colors hover:bg-secondary/60 flex-1 min-w-0"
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
              <ChevronsUpDown className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0" />
            </button>
          </div>

          {/* Primary Nav */}
          <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-1">
            {navItems.map((item) => {
              const isActive = activeTab === item.id
              return (
                <button
                  key={item.id}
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
                  className="mt-3 inline-flex h-8 w-fit items-center justify-center rounded-lg bg-foreground px-3.5 text-xs font-medium text-background transition-opacity hover:opacity-90"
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
                <Layers className="h-4 w-4 flex-shrink-0" strokeWidth={1.75} />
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
                title={isPreviewMode ? 'Sign in' : 'Sign out'}
                aria-label={isPreviewMode ? 'Sign in' : 'Sign out'}
                className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg border border-border text-muted-foreground hover:text-foreground transition-colors"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </aside>

        {/* Main Workspace Content */}
        <main className="flex-1 min-w-0">
          {/* Subtle top bar when viewing preview workspace without session */}
          {isPreviewMode && (
            <div className="border-b border-border bg-secondary/40 px-4 py-2 sm:px-8">
              <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-2 text-xs">
                <p className="text-muted-foreground">
                  Exploring <strong className="font-medium text-foreground">Pictura Platform</strong> workspace preview. Sign in to issue live API keys and manage billing.
                </p>
                <div className="flex items-center gap-2">
                  <Link
                    href="/developers/login"
                    prefetch={false}
                    className="font-medium text-primary hover:underline whitespace-nowrap"
                  >
                    Sign in
                  </Link>
                  <span aria-hidden="true" className="text-border">·</span>
                  <Link
                    href="/developers/signup"
                    prefetch={false}
                    className="font-medium text-foreground hover:underline whitespace-nowrap"
                  >
                    Create account
                  </Link>
                </div>
              </div>
            </div>
          )}

          <div className="mx-auto max-w-4xl px-4 py-6 sm:px-8 sm:py-9">
            {/* HOME TAB (Screenshots 1, 4, 6) */}
            {activeTab === 'home' && (
              <div className="space-y-8">
                <div className="flex items-center justify-between gap-4">
                  <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
                    Home
                  </h1>
                  {dismissedGetStarted && (
                    <button
                      type="button"
                      onClick={() => {
                        setDismissedGetStarted(false)
                        localStorage.removeItem('pictura_platform_dismissed_get_started')
                      }}
                      className="text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
                    >
                      Show checklist
                    </button>
                  )}
                </div>

                {/* Get Started Section (Screenshot 1) */}
                {!dismissedGetStarted && (
                  <section aria-label="Get started">
                    <div className="flex items-center justify-between mb-3.5">
                      <h2 className="text-lg font-semibold text-foreground">Get started</h2>
                      <button
                        type="button"
                        onClick={() => {
                          setDismissedGetStarted(true)
                          localStorage.setItem('pictura_platform_dismissed_get_started', 'true')
                        }}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
                      >
                        <X className="h-3.5 w-3.5" />
                        <span>Dismiss</span>
                      </button>
                    </div>

                    <div className="rounded-2xl border border-border bg-card p-5 sm:p-6">
                      {/* 3 Numbered Steps */}
                      <div className="space-y-2.5">
                        <button
                          type="button"
                          onClick={openCreateKeyModal}
                          className="w-full flex items-center justify-between gap-3 rounded-xl px-2 py-2 text-left transition-colors hover:bg-secondary/50"
                        >
                          <div className="flex items-center gap-3.5">
                            <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-secondary text-foreground">
                              <KeyRound className="h-4 w-4" strokeWidth={1.75} />
                            </span>
                            <span className="text-sm font-medium text-foreground">
                              1. Create an API key
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            {!isPreviewMode && onboardingStatus.hasApiKey && (
                              <span className="inline-flex items-center gap-1 rounded-md bg-primary/12 px-2 py-0.5 text-[11px] font-medium text-primary">
                                <Check className="h-3 w-3" />
                                Done
                              </span>
                            )}
                            <ChevronRight className="h-4 w-4 text-muted-foreground" />
                          </div>
                        </button>

                        <Link
                          href="/developers/playground"
                          prefetch={false}
                          className="w-full flex items-center justify-between gap-3 rounded-xl px-2 py-2 text-left transition-colors hover:bg-secondary/50"
                        >
                          <div className="flex items-center gap-3.5">
                            <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-secondary text-foreground">
                              <Blocks className="h-4 w-4" strokeWidth={1.75} />
                            </span>
                            <span className="text-sm font-medium text-foreground">
                              2. Test models
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            {!isPreviewMode && onboardingStatus.hasTestedModel && (
                              <span className="inline-flex items-center gap-1 rounded-md bg-primary/12 px-2 py-0.5 text-[11px] font-medium text-primary">
                                <Check className="h-3 w-3" />
                                Done
                              </span>
                            )}
                            <ChevronRight className="h-4 w-4 text-muted-foreground" />
                          </div>
                        </Link>

                        <button
                          type="button"
                          onClick={() => setShowPricingModal(true)}
                          className="w-full flex items-center justify-between gap-3 rounded-xl px-2 py-2 text-left transition-colors hover:bg-secondary/50"
                        >
                          <div className="flex items-center gap-3.5">
                            <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-secondary text-foreground">
                              <CircleDollarSign className="h-4 w-4" />
                            </span>
                            <span className="text-sm font-medium text-foreground">
                              3. Add credits
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            {!isPreviewMode && onboardingStatus.hasCredits && (
                              <span className="inline-flex items-center gap-1 rounded-md bg-primary/12 px-2 py-0.5 text-[11px] font-medium text-primary">
                                <Check className="h-3 w-3" />
                                Done
                              </span>
                            )}
                            <ChevronRight className="h-4 w-4 text-muted-foreground" />
                          </div>
                        </button>
                      </div>

                      {/* Quickstart Sub-Cards */}
                      <div className="mt-5 grid gap-3 sm:grid-cols-2">
                        <Link
                          href="/api-docs"
                          prefetch={false}
                          className="group rounded-xl border border-border bg-background p-4 transition-colors hover:border-primary/40"
                        >
                          <div className="flex items-center gap-1.5 text-sm font-medium text-foreground">
                            <span>Developer quickstart</span>
                            <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                          </div>
                          <p className="mt-1 text-xs text-muted-foreground">
                            Make your first API request in minutes
                          </p>
                        </Link>

                        <Link
                          href="/developers/playground"
                          prefetch={false}
                          className="group rounded-xl border border-border bg-background p-4 transition-colors hover:border-primary/40"
                        >
                          <div className="flex items-center gap-1.5 text-sm font-medium text-foreground">
                            <span>Start building with Playground</span>
                            <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                          </div>
                          <p className="mt-1 text-xs text-muted-foreground">
                            Test Pictura models and copy production snippets
                          </p>
                        </Link>
                      </div>
                    </div>
                  </section>
                )}

                {/* Timeframe Filter + Unified Metrics Stack (Screenshots 1 & 6) */}
                <section aria-label="Usage and credits overview">
                  <div className="flex items-center justify-between gap-3 mb-3.5">
                    <h2 className="text-lg font-semibold text-foreground">Activity</h2>
                    <div
                      className="inline-flex items-center rounded-full border border-border bg-secondary/60 p-0.5"
                      role="tablist"
                      aria-label="Usage timeframe"
                    >
                      {(['24h', '7d', '14d', '30d'] as TimeframeKey[]).map((tf) => {
                        const isSelected = timeframe === tf
                        return (
                          <button
                            key={tf}
                            type="button"
                            role="tab"
                            aria-selected={isSelected}
                            onClick={() => setTimeframe(tf)}
                            className={`rounded-full px-3 py-1 text-xs font-medium transition-colors tabular-nums ${
                              isSelected
                                ? 'bg-card text-foreground border border-border'
                                : 'text-muted-foreground hover:text-foreground border border-transparent'
                            }`}
                          >
                            {tf}
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  <DeveloperActivityCard
                    timeframe={timeframe}
                    metrics={timeframeMetrics}
                    creditsBalance={developer.creditsBalance}
                    formattedBalance={formatCurrency(developer.creditsBalance)}
                    onOpenUsage={() => setActiveTab('usage')}
                    onAddCredits={() => setShowPricingModal(true)}
                  />
                </section>

                {/* Next.js Quickstart Snippet */}
                <section aria-label="Next.js quickstart">
                  <div className="flex items-center justify-between gap-3 mb-3.5">
                    <div>
                      <h2 className="text-lg font-semibold text-foreground">Quickstart in Next.js</h2>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Call Pictura from a Next.js App Router API route or server action
                      </p>
                    </div>
                    <Link
                      href="/api-docs"
                      prefetch={false}
                      className="text-xs font-medium text-primary hover:underline whitespace-nowrap"
                    >
                      Full docs
                    </Link>
                  </div>
                  <QuickstartCodeBlock compact defaultLang="nextjs" />
                </section>

                {/* Updates Timeline (Screenshot 6) */}
                <section aria-label="Platform updates">
                  <h2 className="text-lg font-semibold text-foreground mb-4">Updates</h2>
                  <div className="space-y-4">
                    {PLATFORM_UPDATES.map((item) => (
                      <div key={item.id} className="flex items-start gap-3.5">
                        <span className="mt-0.5 flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                          <item.icon className="h-4 w-4" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs text-muted-foreground">{item.date}</p>
                          <h3 className="mt-0.5 text-sm font-semibold text-foreground">
                            {item.title}
                          </h3>
                          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                            {item.description}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                {/* Recommended Models (Screenshot 4) */}
                <section aria-label="Recommended models">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-lg font-semibold text-foreground">
                      Recommended models
                    </h2>
                    <Link
                      href="/models"
                      prefetch={false}
                      className="text-xs font-medium text-primary hover:underline"
                    >
                      View all models
                    </Link>
                  </div>

                  <div className="grid gap-4 md:grid-cols-2">
                    {RECOMMENDED_MODELS.map((model) => (
                      <Link
                        key={model.id}
                        href={`/developers/playground?model=${encodeURIComponent(model.id)}`}
                        prefetch={false}
                        className={`group rounded-2xl border p-5 transition-colors ${
                          model.featured
                            ? 'md:col-span-2 border-[#2D2520] bg-[#1E1916] text-[#FAF8F5] hover:border-primary/60'
                            : 'border-border bg-card text-foreground hover:border-primary/50'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div
                            className={`flex h-12 w-12 flex-col items-center justify-center rounded-xl border font-mono leading-none ${
                              model.featured
                                ? 'border-white/15 bg-white/8 text-[#FAF8F5]'
                                : 'border-border bg-[#1E1916] text-[#FAF8F5]'
                            }`}
                          >
                            <span className="text-sm font-semibold">{model.badgeTop}</span>
                            <span className="mt-0.5 text-[9px] text-white/75">
                              {model.badgeBottom}
                            </span>
                          </div>

                          <span
                            className={`rounded-md px-2 py-0.5 text-[11px] font-medium ${
                              model.featured
                                ? 'bg-primary text-primary-foreground'
                                : 'bg-primary/12 text-primary'
                            }`}
                          >
                            {model.tag}
                          </span>
                        </div>

                        <h3 className="mt-4 text-base font-semibold">{model.name}</h3>
                        <p
                          className={`mt-1.5 text-sm leading-relaxed ${
                            model.featured ? 'text-[#D6CBC0]' : 'text-muted-foreground'
                          }`}
                        >
                          {model.description}
                        </p>
                      </Link>
                    ))}
                  </div>
                </section>
              </div>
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
                              aria-label={`Copy ${key.name}`}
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

                <div className="rounded-2xl border border-border bg-card p-5">
                  <div className="flex items-start gap-3">
                    <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <Shield className="h-4 w-4" />
                    </span>
                    <div>
                      <h3 className="text-sm font-semibold text-foreground">
                        Keep your secret keys private
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                        Store keys in environment variables on your server. Never commit secret keys to public Git repositories or expose them in browser bundles.
                      </p>
                    </div>
                  </div>
                </div>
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
                  <div className="inline-flex items-center rounded-full border border-border bg-secondary/60 p-0.5 self-start">
                    {(['24h', '7d', '14d', '30d'] as TimeframeKey[]).map((tf) => (
                      <button
                        key={tf}
                        type="button"
                        onClick={() => setTimeframe(tf)}
                        className={`rounded-full px-3 py-1 text-xs font-medium transition-colors tabular-nums ${
                          timeframe === tf
                            ? 'bg-card text-foreground border border-border'
                            : 'text-muted-foreground hover:text-foreground border border-transparent'
                        }`}
                      >
                        {tf}
                      </button>
                    ))}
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

                <div className="rounded-2xl border border-border bg-card p-5">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-sm font-semibold text-foreground">
                      Request volume ({timeframe})
                    </h2>
                    <span className="text-xs font-mono text-muted-foreground tabular-nums">
                      {timeframeMetrics.requests.toLocaleString()} total
                    </span>
                  </div>
                  <UsageSparkline series={timeframeMetrics.series} />
                </div>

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
                        {developer.tier === 'free' ? 'Free trial' : `${developer.tier} plan`}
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

                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => setShowPricingModal(true)}
                          className="inline-flex h-9 w-fit items-center justify-center rounded-lg bg-foreground px-4 text-[13px] font-medium text-background transition-opacity hover:opacity-90"
                        >
                          Add payment details
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveTab('usage')}
                          className="inline-flex h-9 w-fit items-center justify-center rounded-lg border border-border bg-card px-4 text-[13px] font-medium text-foreground transition-colors hover:bg-secondary/60"
                        >
                          View usage and spend
                        </button>
                      </div>
                    </div>

                    {/* 5 Icon-List Billing Settings Rows */}
                    <div className="space-y-2.5 border-t border-border pt-6">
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
                          icon: ReceiptText,
                          title: 'Billing history',
                          description: 'View past and current invoices',
                          onClick: () => setBillingSubTab('billing-history'),
                        },
                        {
                          id: 'preferences',
                          icon: SlidersHorizontal,
                          title: 'Preferences',
                          description: 'Manage billing information',
                          onClick: () => setActiveTab('settings'),
                        },
                        {
                          id: 'usage-limits',
                          icon: Gauge,
                          title: 'Usage limits',
                          description: `Set monthly spend limits (Current: ${formatCurrency(monthlySpendLimit)}/mo)`,
                          onClick: () => setShowUsageLimitsEditor((prev) => !prev),
                        },
                        {
                          id: 'pricing',
                          icon: Tag,
                          title: 'Pricing',
                          description: 'View credit bundles, pricing, and FAQs',
                          onClick: () => setShowPricingModal(true),
                        },
                      ].map((row) => (
                        <button
                          key={row.id}
                          type="button"
                          onClick={row.onClick}
                          className="w-full flex items-center justify-between gap-3.5 rounded-xl p-2 -mx-2 text-left transition-colors hover:bg-secondary/50"
                        >
                          <div className="flex items-center gap-3.5 min-w-0">
                            <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl border border-border bg-card text-foreground">
                              <row.icon className="h-[18px] w-[18px]" strokeWidth={1.75} />
                            </span>
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-foreground">{row.title}</p>
                              <p className="mt-0.5 text-xs text-muted-foreground truncate">
                                {row.description}
                              </p>
                            </div>
                          </div>
                          <ChevronRight className="h-4 w-4 text-muted-foreground flex-shrink-0" strokeWidth={1.75} />
                        </button>
                      ))}
                    </div>

                    {/* Inline Interactive Monthly Usage Limits Editor */}
                    {showUsageLimitsEditor && (
                      <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <h3 className="text-sm font-semibold text-foreground">
                              Monthly spend limit
                            </h3>
                            <p className="text-xs text-muted-foreground">
                              Cap automatic API usage per calendar month.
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
                                toast.success(`Monthly spend limit set to ${formatCurrency(cap)}`)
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
                    Manage your developer profile and organization preferences.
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
                      Switch org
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
                      <h2 className="text-base font-semibold text-foreground">Organizations</h2>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        Create and switch between dedicated API workspaces for your projects or teams.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowCreateOrgModal(true)}
                      className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-foreground px-4 text-xs font-medium text-background hover:opacity-90 transition-opacity self-start sm:self-auto"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Create organization</span>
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
              Create organization
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Organize API keys, usage, and team workflows under a dedicated workspace.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div>
              <Label htmlFor="dash-org-name" className="text-xs font-semibold text-foreground">
                Organization name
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
              Create organization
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

      {/* Buy Credits Modal (Flat, zero gradients/shadows) */}
      <Dialog open={showPricingModal} onOpenChange={setShowPricingModal}>
        <DialogContent className="sm:max-w-lg rounded-2xl border border-border bg-card p-0 overflow-hidden">
          <div className="border-b border-border bg-secondary/40 px-5 py-4">
            <DialogTitle className="text-base font-semibold text-foreground">
              Add API credits
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground mt-0.5">
              Choose a prepaid credit bundle. Credits never expire.
            </DialogDescription>
          </div>

          <div className="p-4 space-y-2 max-h-[52vh] overflow-y-auto">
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
                  className={`w-full flex items-center justify-between p-3.5 rounded-xl border text-left transition-colors ${
                    isSelected
                      ? 'border-primary bg-primary/[0.06]'
                      : 'border-border bg-background hover:bg-secondary/40'
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-foreground">{plan.name}</span>
                      {plan.popular && (
                        <span className="text-[11px] font-medium text-primary">· Recommended</span>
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
                    {isSelected && <Check className="h-4 w-4 text-primary" />}
                  </div>
                </button>
              )
            })}
          </div>

          <div className="border-t border-border px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-[11px] text-muted-foreground">
              Secure checkout powered by Paystack
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowPricingModal(false)}
                className="inline-flex h-9 items-center justify-center rounded-lg border border-border bg-background px-3.5 text-[13px] font-medium text-foreground hover:bg-secondary/60 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  if (!selectedPlan || !developer) return
                  if (isPreviewMode) {
                    toast.info('Sign in to purchase live API credits via Paystack.')
                    window.location.href = '/developers/login'
                    return
                  }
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
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-foreground px-4 text-[13px] font-medium text-background hover:opacity-90 transition-opacity disabled:opacity-50"
              >
                {processingPayment ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Processing...
                  </>
                ) : selectedPlan ? (
                  <>
                    <Lock className="h-3.5 w-3.5" strokeWidth={1.75} />
                    Continue ({CURRENCY_SYMBOLS[developer.currency] || '₦'}
                    {selectedPlan.price.toLocaleString()})
                  </>
                ) : (
                  'Select a bundle'
                )}
              </button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
