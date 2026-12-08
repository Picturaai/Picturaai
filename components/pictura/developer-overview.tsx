'use client'

import Link from 'next/link'
import { ArrowUpRight, Check, Code2, KeyRound, Plus, TerminalSquare, BookOpenText } from 'lucide-react'
import { DeveloperActivityCard } from '@/components/pictura/developer-activity-card'
import { QuickstartCodeBlock } from '@/components/pictura/quickstart-code-block'

interface OverviewProps {
  developer: {
    name: string
    creditsBalance: number
    usage: { thisMonth: number; lastMonth: number; totalRequests: number }
    apiKeys: { id: string; name: string; keyPreview: string; requestsCount: number; isActive: boolean; lastUsed: string | null }[]
  }
  formattedBalance: string
  onCreateKey: () => void
  onManageKeys: () => void
  onAddCredits: () => void
  checklistDismissed: boolean
  onToggleChecklist: () => void
}

export function DeveloperOverview({ developer, formattedBalance, onCreateKey, onManageKeys, onAddCredits, checklistDismissed, onToggleChecklist }: OverviewProps) {
  const activeKeys = developer.apiKeys.filter((key) => key.isActive)
  const steps = [activeKeys.length > 0, developer.usage.totalRequests > 0, developer.creditsBalance > 0]
  return (
    <div className="dev-overview">
      <header className="dev-page-heading">
        <div><p className="dev-eyebrow">Developer workspace</p><h1>Your API, at a glance.</h1><p>Your usage, keys and next steps. All in one place.</p></div>
        <button type="button" className="dev-button" onClick={onCreateKey}><Plus size={16} />Create API key</button>
      </header>
      <section className="dev-stat-grid" aria-label="Account overview">
        <div className="dev-balance"><div className="dev-stat-label">Available balance<KeyRound size={17} aria-hidden="true" /></div><strong>{formattedBalance}</strong><div className="dev-stat-footer"><span>Prepaid API credits</span><button type="button" onClick={onAddCredits}>Add credits<ArrowUpRight size={16} /></button></div></div>
        <div className="dev-stat"><span className="dev-stat-label">Requests this month</span><strong>{developer.usage.thisMonth.toLocaleString()}</strong><span className="dev-stat-note">{developer.usage.lastMonth.toLocaleString()} last month</span></div>
        <button type="button" className="dev-stat dev-stat-action" onClick={onManageKeys}><span className="dev-stat-label">Active API keys<KeyRound size={17} /></span><strong>{activeKeys.length}</strong><span className="dev-stat-note">Manage keys<ArrowUpRight size={16} /></span></button>
      </section>
      <div className="dev-workspace-grid">
        <div className="dev-main-column"><DeveloperActivityCard />
          <section className="dev-surface dev-keys-preview">
            <div className="dev-section-heading"><div><h2>API keys</h2><p>Keep secret keys on your server.</p></div><button type="button" className="dev-text-link" onClick={onManageKeys}>Manage keys<ArrowUpRight size={16} /></button></div>
            {developer.apiKeys.length ? developer.apiKeys.slice(0, 3).map((key) => <div key={key.id} className="dev-key-row"><span className="dev-icon"><KeyRound size={17} /></span><div><h3>{key.name}</h3><code>{key.keyPreview}</code></div><span className="dev-key-state">{key.isActive ? 'Active' : 'Inactive'}</span></div>) : <div className="dev-empty"><KeyRound size={24} /><h3>Your first key starts here</h3><p>Create a key, save it securely, then make your first request.</p><button type="button" className="dev-button" onClick={onCreateKey}><Plus size={16} />Create API key</button></div>}
          </section>
        </div>
        <aside className="dev-side-column">
          <section className="dev-surface dev-start">
            <div className="dev-section-heading"><div><h2>Start building</h2><p>{steps.filter(Boolean).length} of 3 steps complete</p></div><button className="dev-text-link" type="button" onClick={onToggleChecklist}>{checklistDismissed ? 'Show' : 'Hide'}</button></div>
            {!checklistDismissed && <div className="dev-checklist">
              <button type="button" onClick={onCreateKey}><span className={steps[0] ? 'dev-step-done' : ''}>{steps[0] ? <Check size={15} /> : '1'}</span><span>Create an API key<small>Save your secret once</small></span><ArrowUpRight size={16} /></button>
              <Link href="/developers/playground"><span className={steps[1] ? 'dev-step-done' : ''}>{steps[1] ? <Check size={15} /> : '2'}</span><span>Make a request<small>Try the playground</small></span><ArrowUpRight size={16} /></Link>
              <button type="button" onClick={onAddCredits}><span className={steps[2] ? 'dev-step-done' : ''}>{steps[2] ? <Check size={15} /> : '3'}</span><span>Add credits<small>Fund your API balance</small></span><ArrowUpRight size={16} /></button>
            </div>}
          </section>
          <section className="dev-quickstart">
            <div className="dev-section-heading"><div><span className="dev-icon"><Code2 size={18} /></span><h2>From key to first request</h2><p>A server-side Next.js example.</p></div></div>
            <QuickstartCodeBlock compact defaultLang="nextjs" />
            <Link className="dev-resource" href="/api-docs"><BookOpenText size={17} /><span>Read the API docs</span><ArrowUpRight size={16} /></Link>
            <Link className="dev-resource" href="/developers/playground"><TerminalSquare size={17} /><span>Open playground</span><ArrowUpRight size={16} /></Link>
          </section>
        </aside>
      </div>
    </div>
  )
}
