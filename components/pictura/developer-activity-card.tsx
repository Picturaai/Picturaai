'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowUpRight, Activity, RefreshCw } from 'lucide-react'

export interface DeveloperAnalytics {
  overview: { total_requests: number; total_credits_used: number; avg_generation_time: number; success_rate: number }
  daily_usage: { date: string; requests: number; credits: number }[]
  recent_requests: { endpoint: string; status: string; credits_used: number; generation_time_ms: number | null; created_at: string }[]
}

export function DeveloperActivityCard() {
  const [range, setRange] = useState('7d')
  const [data, setData] = useState<DeveloperAnalytics | null>(null)
  const [error, setError] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    setData(null)
    setError(false)
    const token = localStorage.getItem('pictura_session')
    fetch(`/api/developers/analytics?range=${range}`, {
      credentials: 'include',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      signal: controller.signal,
    }).then(async (response) => {
      if (!response.ok) throw new Error('Analytics unavailable')
      const result = await response.json()
      if (!controller.signal.aborted) setData(result)
    }).catch(() => {
      if (!controller.signal.aborted) setError(true)
    })
    return () => controller.abort()
  }, [range, attempt])

  const max = Math.max(1, ...(data?.daily_usage.map((day) => Number(day.requests)) ?? []))
  return (
    <section className="dev-surface dev-activity" aria-label="API activity">
      <div className="dev-section-heading">
        <div><h2>API activity</h2><p>Recorded requests, not estimates.</p></div>
        <select aria-label="Activity date range" value={range} onChange={(e) => setRange(e.target.value)} className="dev-select">
          <option value="24h">Last 24 hours</option><option value="7d">Last 7 days</option><option value="30d">Last 30 days</option><option value="90d">Last 90 days</option>
        </select>
      </div>
      {error ? (
        <div className="dev-empty" role="alert">
          <Activity size={24} /><h3>Activity is unavailable</h3><p>Your balance and keys are still available. Try loading activity again.</p>
          <button type="button" className="dev-button dev-button-secondary" onClick={() => setAttempt((n) => n + 1)}><RefreshCw size={16} />Retry activity</button>
        </div>
      ) : !data ? <div className="dev-empty" role="status">Loading activity…</div> : (
        <>
          <div className="dev-activity-totals">
            <div><span>Requests in range</span><strong>{Number(data.overview.total_requests).toLocaleString()}</strong></div>
            <div><span>Credits used</span><strong>{Number(data.overview.total_credits_used).toLocaleString()}</strong></div>
            <div><span>Success rate</span><strong>{Number(data.overview.total_requests) > 0 ? `${Number(data.overview.success_rate).toFixed(1)}%` : '—'}</strong></div>
          </div>
          {data.daily_usage.length ? (
            <div className="dev-chart" role="img" aria-label={`Daily recorded requests for the last ${range}`}>
              {data.daily_usage.map((day) => (
                <div key={day.date} className="dev-chart-column" title={`${day.date.slice(0, 10)}: ${day.requests} requests`}>
                  <span className="dev-chart-number">{Number(day.requests).toLocaleString()}</span>
                  <div className="dev-chart-track"><span style={{ height: `${Number(day.requests) / max * 100}%` }} /></div>
                  <span className="dev-chart-date">{new Date(day.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })}</span>
                </div>
              ))}
            </div>
          ) : <div className="dev-empty"><Activity size={24} /><h3>No requests in this range</h3><p>Recorded API requests will appear here after you start building.</p></div>}
          <div className="dev-section-heading dev-recent-heading"><div><h3>Recent requests</h3><p>Latest recorded activity across all dates</p></div><Link href="/developers/analytics" className="dev-text-link">Analytics<ArrowUpRight size={16} /></Link></div>
          {data.recent_requests.length ? <div className="dev-request-list">
            {data.recent_requests.slice(0, 5).map((request, index) => (
              <div key={`${request.created_at}-${index}`} className="dev-request-row">
                <span className={`dev-status-dot ${request.status === 'success' ? 'dev-status-success' : ''}`} />
                <div className="dev-request-detail"><code>{request.endpoint}</code><span>{new Date(request.created_at).toLocaleString()} · {request.status}</span></div>
                <span className="dev-request-cost">{Number(request.credits_used).toLocaleString()}<small>credits</small></span>
              </div>
            ))}
          </div> : <p className="dev-empty-note">No recorded requests yet. Your first request will show up here.</p>}
        </>
      )}
    </section>
  )
}
