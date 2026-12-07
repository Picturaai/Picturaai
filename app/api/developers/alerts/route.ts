import { NextRequest, NextResponse } from 'next/server'
import { sql } from '@/lib/db'
import { requireDeveloperSession } from '@/lib/developer-auth'
import { validatePublicWebhookUrl } from '@/lib/security-utils'

// Get all alerts for the authenticated developer
export async function GET(request: NextRequest) {
  try {
    const session = await requireDeveloperSession(request)
    if (!session.ok) return session.response

    const alerts = await sql`
      SELECT * FROM credit_alerts
      WHERE developer_id = ${session.developerId}
      ORDER BY threshold_amount DESC
    `

    return NextResponse.json({ alerts })
  } catch (error) {
    console.error('Alerts fetch error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// Create a new alert
export async function POST(request: NextRequest) {
  try {
    const session = await requireDeveloperSession(request)
    if (!session.ok) return session.response

    const { threshold_amount, alert_type = 'email', webhook_url } = await request.json()

    const threshold = Number(threshold_amount)
    if (!Number.isFinite(threshold) || threshold <= 0) {
      return NextResponse.json({ error: 'Invalid threshold amount' }, { status: 400 })
    }

    if (!['email', 'webhook', 'both'].includes(alert_type)) {
      return NextResponse.json({ error: 'Invalid alert type' }, { status: 400 })
    }

    let safeWebhookUrl: string | null = null
    if (alert_type === 'webhook' || alert_type === 'both') {
      const check = await validatePublicWebhookUrl(webhook_url, { requireHttps: true })
      if (!check.valid || !check.normalizedUrl) {
        return NextResponse.json({ error: check.reason || 'Invalid webhook URL' }, { status: 400 })
      }
      safeWebhookUrl = check.normalizedUrl
    }

    const result = await sql`
      INSERT INTO credit_alerts (developer_id, threshold_amount, alert_type, webhook_url)
      VALUES (${session.developerId}, ${threshold}, ${alert_type}, ${safeWebhookUrl})
      ON CONFLICT (developer_id, threshold_amount) DO UPDATE
      SET alert_type = ${alert_type}, webhook_url = ${safeWebhookUrl}, is_active = true
      RETURNING *
    `

    return NextResponse.json({ alert: result[0] })
  } catch (error) {
    console.error('Alert create error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// Delete an alert
export async function DELETE(request: NextRequest) {
  try {
    const session = await requireDeveloperSession(request)
    if (!session.ok) return session.response

    const { searchParams } = new URL(request.url)
    const alertId = searchParams.get('id')

    if (!alertId) {
      return NextResponse.json({ error: 'Alert ID required' }, { status: 400 })
    }

    await sql`
      DELETE FROM credit_alerts
      WHERE id = ${alertId} AND developer_id = ${session.developerId}
    `

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Alert delete error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// Check and trigger alerts (called after credit deduction)
export async function checkAndTriggerAlerts(developerId: string, currentCredits: number) {
  try {
    const alertsToTrigger = await sql`
      SELECT * FROM credit_alerts
      WHERE developer_id = ${developerId}
        AND is_active = true
        AND threshold_amount >= ${currentCredits}
        AND (last_triggered_at IS NULL OR last_triggered_at < NOW() - INTERVAL '24 hours')
    `

    for (const alert of alertsToTrigger) {
      const logRows = await sql`
        INSERT INTO webhook_logs (developer_id, event_type, payload, status)
        VALUES (
          ${developerId},
          'credit_alert',
          ${JSON.stringify({ threshold: alert.threshold_amount, current_credits: currentCredits })},
          'pending'
        )
        RETURNING id
      `
      const logId = logRows[0]?.id ?? null

      if ((alert.alert_type === 'webhook' || alert.alert_type === 'both') && alert.webhook_url) {
        let status = 'failed'
        let responseStatus: number | null = null

        try {
          // Re-validate outbound webhook target before delivery to block SSRF and DNS rebinding
          const urlCheck = await validatePublicWebhookUrl(alert.webhook_url, { requireHttps: true })
          if (urlCheck.valid && urlCheck.normalizedUrl) {
            const response = await fetch(urlCheck.normalizedUrl, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              redirect: 'error',
              body: JSON.stringify({
                event: 'credit_alert',
                threshold: alert.threshold_amount,
                current_credits: currentCredits,
                timestamp: new Date().toISOString(),
              }),
            })
            status = response.ok ? 'sent' : 'failed'
            responseStatus = response.status
          }
        } catch (error) {
          console.error(`Credit alert webhook delivery failed for developer ${developerId}:`, error)
        }

        if (logId !== null) {
          await sql`
            UPDATE webhook_logs
            SET status = ${status},
                response_status = ${responseStatus},
                sent_at = NOW()
            WHERE id = ${logId}
          `
        }
      }

      await sql`
        UPDATE credit_alerts
        SET last_triggered_at = NOW()
        WHERE id = ${alert.id}
      `
    }
  } catch (error) {
    console.error('Alert check error:', error)
  }
}
