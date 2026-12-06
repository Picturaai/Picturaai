import type { NextRequest } from 'next/server'
import type { NextResponse } from 'next/server'
import { sql } from '@/lib/db'
import { hashPassword } from '@/lib/email'
import { apiV1Error, parseBearerApiKey } from '@/lib/api-v1-utils'

export type ApiKeyContext = {
  keyId: string
  keyName: string
  developerId: string
  credits: number
  currency: string
  tier: string
}

export type ApiKeyAuthResult =
  | { ok: true; context: ApiKeyContext }
  | { ok: false; response: NextResponse }

/**
 * Validates the `Authorization: Bearer <api key>` header for public /api/v1 routes.
 * Matches hashed keys (`key_prefix` + `key_hash`) in `api_keys` and reads
 * `developers.credits_balance` with resilient fallbacks across schema versions.
 */
export async function authenticateApiKey(request: NextRequest): Promise<ApiKeyAuthResult> {
  const apiKey = parseBearerApiKey(request.headers.get('authorization'))
  if (!apiKey) {
    return {
      ok: false,
      response: apiV1Error(
        'Missing or malformed API key. Provide "Authorization: Bearer <your_api_key>".',
        401,
        'unauthorized'
      ),
    }
  }

  if (!process.env.DATABASE_URL) {
    return {
      ok: false,
      response: apiV1Error(
        'API authentication database is not configured on this environment',
        503,
        'database_unavailable'
      ),
    }
  }

  const keyPrefix = apiKey.slice(0, 12)
  const keyHash = hashPassword(apiKey)

  let keyResult: Record<string, unknown>[]
  try {
    keyResult = (await sql`
      SELECT
        ak.id as key_id,
        ak.name as key_name,
        d.id as developer_id,
        COALESCE(d.credits_balance, 0) as credits_balance,
        COALESCE(d.currency, 'USD') as currency,
        COALESCE(d.tier, 'free') as tier
      FROM api_keys ak
      JOIN developers d ON ak.developer_id = d.id
      WHERE ak.key_prefix = ${keyPrefix}
        AND ak.key_hash = ${keyHash}
        AND COALESCE(ak.is_active, true) = true
      LIMIT 1
    `) as Record<string, unknown>[]
  } catch {
    // Fallback query when optional columns such as `tier` or `currency` are absent
    keyResult = (await sql`
      SELECT
        ak.id as key_id,
        ak.name as key_name,
        d.id as developer_id,
        COALESCE(d.credits_balance, 0) as credits_balance,
        'USD'::text as currency,
        'free'::text as tier
      FROM api_keys ak
      JOIN developers d ON ak.developer_id = d.id
      WHERE ak.key_prefix = ${keyPrefix}
        AND ak.key_hash = ${keyHash}
        AND COALESCE(ak.is_active, true) = true
      LIMIT 1
    `) as Record<string, unknown>[]
  }

  if (keyResult.length === 0) {
    return {
      ok: false,
      response: apiV1Error('Invalid or inactive API key', 401, 'invalid_key'),
    }
  }

  const row = keyResult[0]
  const keyId = String(row.key_id)

  // Track key last-used metadata without ever failing an authenticated call
  sql`
    UPDATE api_keys
    SET last_used_at = NOW(), requests_count = COALESCE(requests_count, 0) + 1
    WHERE id = ${keyId}
  `.catch(() => {})

  return {
    ok: true,
    context: {
      keyId,
      keyName: String(row.key_name || 'API Key'),
      developerId: String(row.developer_id),
      credits: Number(row.credits_balance) || 0,
      currency: String(row.currency || 'USD').toUpperCase(),
      tier: String(row.tier || 'free').toLowerCase(),
    },
  }
}

/** Returns a 402 response when the developer cannot cover `cost`. */
export function insufficientCredits(
  context: ApiKeyContext,
  cost: number,
  includeAmounts = true
): NextResponse | null {
  if (context.credits >= cost) return null
  return apiV1Error(
    'Insufficient credits',
    402,
    'insufficient_credits',
    includeAmounts
      ? {
          required: cost,
          available: context.credits,
          currency: context.currency,
        }
      : undefined
  )
}

export type UsageRecord = {
  developerId: string
  endpoint: string
  model?: string
  creditsUsed: number
  usdEquivalent?: number
  generationTimeMs: number
  promptLength?: number
  requestData?: Record<string, unknown>
  description?: string
  status?: string
}

/**
 * Deducts credits from `developers.credits_balance` and safely records usage in
 * `api_usage`, `usage_analytics`, and `credit_transactions`. Returns the
 * developer's updated remaining credit balance.
 */
export async function recordApiUsage({
  developerId,
  endpoint,
  model = 'pi-1.5-turbo',
  creditsUsed,
  usdEquivalent,
  generationTimeMs,
  promptLength,
  requestData,
  description,
  status = 'success',
}: UsageRecord): Promise<number> {
  let remaining = 0

  try {
    const updated = (await sql`
      UPDATE developers
      SET credits_balance = GREATEST(0, COALESCE(credits_balance, 0) - ${creditsUsed}),
          updated_at = NOW()
      WHERE id = ${developerId}
      RETURNING credits_balance
    `) as Record<string, unknown>[]
    remaining = Number(updated[0]?.credits_balance) || 0
  } catch {
    // Fallback if `updated_at` column does not exist on older table definitions
    const updated = (await sql`
      UPDATE developers
      SET credits_balance = GREATEST(0, COALESCE(credits_balance, 0) - ${creditsUsed})
      WHERE id = ${developerId}
      RETURNING credits_balance
    `) as Record<string, unknown>[]
    remaining = Number(updated[0]?.credits_balance) || 0
  }

  // Record in `api_usage` (used by /api/developers/dashboard)
  await sql`
    INSERT INTO api_usage (developer_id, endpoint, model, credits_used, request_data, response_status)
    VALUES (
      ${developerId},
      ${endpoint},
      ${model},
      ${creditsUsed},
      ${JSON.stringify(requestData ?? {})},
      ${status}
    )
  `.catch(() => {})

  // Record in `usage_analytics` (used by /api/developers/analytics)
  if (promptLength === undefined) {
    await sql`
      INSERT INTO usage_analytics (developer_id, endpoint, generation_time_ms, credits_used, status)
      VALUES (${developerId}, ${endpoint}, ${generationTimeMs}, ${creditsUsed}, ${status})
    `.catch(() => {})
  } else {
    await sql`
      INSERT INTO usage_analytics (developer_id, endpoint, prompt_length, generation_time_ms, credits_used, status)
      VALUES (${developerId}, ${endpoint}, ${promptLength}, ${generationTimeMs}, ${creditsUsed}, ${status})
    `.catch(() => {})
  }

  // Record credit transaction ledger entry
  await sql`
    INSERT INTO credit_transactions (developer_id, type, amount, usd_equivalent, description, balance_after)
    VALUES (
      ${developerId},
      'api_usage',
      ${-creditsUsed},
      ${-(usdEquivalent ?? creditsUsed)},
      ${description || `API usage: ${endpoint}`},
      ${remaining}
    )
  `.catch(async () => {
    await sql`
      INSERT INTO credit_transactions (developer_id, type, amount, description)
      VALUES (
        ${developerId},
        'api_usage',
        ${-creditsUsed},
        ${description || `API usage: ${endpoint}`}
      )
    `.catch(() => {})
  })

  return remaining
}
