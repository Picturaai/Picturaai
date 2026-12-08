import { sql } from '@/lib/db'
import { LIP_SYNC_CREDIT_COST, type LipSyncJob, type LipSyncStatus } from '@/lib/lip-sync-config'

export interface StoredLipSyncJob {
  id: string
  developer_id: string
  provider_id: string | null
  status: LipSyncStatus
  result_url: string | null
  error: string | null
  cost: number
  created_at?: string | Date
}

let tableReady: Promise<void> | undefined
export async function ensureLipSyncJobs() {
  if (!tableReady) tableReady = (async () => {
    await sql`
      CREATE TABLE IF NOT EXISTS lip_sync_jobs (
        id UUID PRIMARY KEY,
        developer_id TEXT NOT NULL,
        provider_id TEXT,
        status TEXT NOT NULL DEFAULT 'submitting',
        result_url TEXT,
        error TEXT,
        cost NUMERIC NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `
    // Durable cross-instance guard: no parallel provider submissions for an account.
    await sql`
      CREATE UNIQUE INDEX IF NOT EXISTS lip_sync_one_active_per_developer
      ON lip_sync_jobs (developer_id)
      WHERE status IN ('submitting', 'queued', 'processing', 'unknown')
    `
  })().catch(error => { tableReady = undefined; throw error })
  await tableReady
}

export async function findLipSyncJob(id: string, developerId: string) {
  await ensureLipSyncJobs()
  const rows = await sql`
    SELECT * FROM lip_sync_jobs WHERE id = ${id} AND developer_id = ${developerId}
  `
  return (rows[0] as StoredLipSyncJob | undefined) || null
}

export async function latestLipSyncJob(developerId: string) {
  await ensureLipSyncJobs()
  const rows = await sql`
    SELECT * FROM lip_sync_jobs WHERE developer_id = ${developerId}
    ORDER BY created_at DESC LIMIT 1
  `
  return (rows[0] as StoredLipSyncJob | undefined) || null
}

export async function reserveLipSyncJob(id: string, developerId: string) {
  await ensureLipSyncJobs()
  // One statement = one atomic reservation. A duplicate UUID or active-job
  // constraint rolls back the credit debit, including concurrent retries.
  const rows = await sql`
    WITH charged AS (
      UPDATE developers
      SET credits_balance = credits_balance - ${LIP_SYNC_CREDIT_COST}
      WHERE id::text = ${developerId}
        AND credits_balance >= ${LIP_SYNC_CREDIT_COST}
        AND NOT EXISTS (SELECT 1 FROM lip_sync_jobs WHERE id = ${id})
      RETURNING id
    )
    INSERT INTO lip_sync_jobs (id, developer_id, cost)
    SELECT ${id}, ${developerId}, ${LIP_SYNC_CREDIT_COST} FROM charged
    RETURNING *
  `
  return (rows[0] as StoredLipSyncJob | undefined) || null
}

export async function attachLipSyncProvider(id: string, providerId: string) {
  await sql`
    UPDATE lip_sync_jobs SET provider_id = ${providerId}, status = 'queued', updated_at = NOW()
    WHERE id = ${id} AND status = 'submitting'
  `
}

export async function markLipSyncUnknown(id: string) {
  await sql`
    UPDATE lip_sync_jobs SET status = 'unknown',
      error = 'Submission could not be confirmed. Do not submit again; contact support with this job ID.',
      updated_at = NOW()
    WHERE id = ${id} AND status = 'submitting'
  `
}

export async function finishLipSyncJob(id: string, url: string) {
  // Claim the transition before writing usage. Parallel/repeated polls cannot
  // double-charge or record duplicate usage. Credits were reserved at submission.
  const rows = await sql`
    UPDATE lip_sync_jobs SET status = 'completed', result_url = ${url}, updated_at = NOW(), error = NULL
    WHERE id = ${id} AND status IN ('queued', 'processing')
    RETURNING *
  `
  const job = rows[0] as StoredLipSyncJob | undefined
  if (!job) return
  // Same balance and reporting tables as recordApiUsage; no second debit.
  // Select the native developer ID so both legacy integer and UUID schemas work.
  // Reporting is best-effort, like the existing usage recorder.
  await Promise.all([
    sql`
      INSERT INTO api_usage (developer_id, endpoint, model, credits_used, request_data, response_status)
      SELECT id, '/api/generate/lip-sync', 'kling-avatar-v2-standard', ${job.cost},
        ${JSON.stringify({ jobId: id })}, 'success'
      FROM developers WHERE id::text = ${job.developer_id}
    `.catch(() => {}),
    sql`
      INSERT INTO credit_transactions (developer_id, type, amount, description)
      SELECT id, 'api_usage', ${-Number(job.cost)}, ${`Lip sync: ${id}`}
      FROM developers WHERE id::text = ${job.developer_id}
    `.catch(() => {}),
  ])
}

export async function failLipSyncJob(id: string, error: string) {
  // Refunding and the status transition are inseparable; exactly once even
  // when several tabs observe the same failed upstream job.
  await sql`
    WITH failed AS (
      UPDATE lip_sync_jobs SET status = 'failed', error = ${error}, updated_at = NOW()
      WHERE id = ${id} AND status NOT IN ('failed', 'completed')
      RETURNING developer_id, cost
    )
    UPDATE developers SET credits_balance = credits_balance + failed.cost
    FROM failed WHERE developers.id::text = failed.developer_id
  `
}

export function publicLipSyncJob(job: StoredLipSyncJob): LipSyncJob {
  return {
    id: job.id, status: job.status, credits: Number(job.cost),
    ...(job.result_url ? { url: job.result_url } : {}),
    ...(job.error ? { error: job.error } : {}),
  }
}
