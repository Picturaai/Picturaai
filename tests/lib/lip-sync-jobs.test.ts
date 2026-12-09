// @vitest-environment node
import { PGlite } from '@electric-sql/pglite'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
const state = vi.hoisted(() => ({ db: null as PGlite | null }))
vi.mock('@/lib/db', () => ({
  sql: async (parts: TemplateStringsArray, ...values: unknown[]) => {
    const text = parts.reduce((sql, part, index) => sql + (index ? `$${index}` : '') + part, '')
    return (await state.db!.query(text, values)).rows
  },
}))
import {
  ensureLipSyncJobs, reserveLipSyncJob, findLipSyncJob, latestLipSyncJob,
  attachLipSyncProvider, failLipSyncJob, finishLipSyncJob, markLipSyncUnknown,
} from '@/lib/lip-sync-jobs'
import { LIP_SYNC_CREDIT_COST } from '@/lib/lip-sync-config'
const owner = '10000000-0000-4000-8000-000000000001'
const other = '10000000-0000-4000-8000-000000000002'
const id = '20000000-0000-4000-8000-000000000001'
const id2 = '20000000-0000-4000-8000-000000000002'
async function balance() {
  const rows = await state.db!.query<{ credits_balance: string }>('SELECT credits_balance FROM developers WHERE id=$1', [owner])
  return Number(rows.rows[0].credits_balance)
}
beforeAll(async () => {
  state.db = new PGlite()
  await state.db.exec(`
    CREATE TABLE developers (id UUID PRIMARY KEY, credits_balance NUMERIC);
    CREATE TABLE api_usage (
      id SERIAL PRIMARY KEY, developer_id UUID, endpoint TEXT, model TEXT,
      credits_used NUMERIC, request_data JSONB, response_status TEXT
    );
    CREATE TABLE credit_transactions (
      id SERIAL PRIMARY KEY, developer_id UUID, type TEXT, amount NUMERIC, description TEXT
    );
  `)
  await ensureLipSyncJobs()
}, 30_000)
beforeEach(async () => {
  await state.db!.exec('TRUNCATE lip_sync_jobs, developers, api_usage, credit_transactions')
  await state.db!.query('INSERT INTO developers VALUES ($1,100), ($2,100)', [owner, other])
})
afterAll(async () => { await state.db?.close() })

describe('durable atomic lip-sync credits (embedded PostgreSQL, no production DB)', () => {
  it('reserves the configured cost from the existing account balance', async () => {
    const job = await reserveLipSyncJob(id, owner)
    expect(job?.status).toBe('submitting')
    expect(await balance()).toBe(100 - LIP_SYNC_CREDIT_COST)
  })
  it('does not overdraw an insufficient balance', async () => {
    await state.db!.query('UPDATE developers SET credits_balance=1 WHERE id=$1', [owner])
    expect(await reserveLipSyncJob(id, owner)).toBeNull()
    expect(await balance()).toBe(1)
    expect(await latestLipSyncJob(owner)).toBeNull()
  })
  it('does not debit twice on a duplicate request ID', async () => {
    await reserveLipSyncJob(id, owner)
    expect(await reserveLipSyncJob(id, owner)).toBeNull()
    expect(await balance()).toBe(100 - LIP_SYNC_CREDIT_COST)
  })
  it('rolls back the debit when another active job violates the unique guard', async () => {
    await reserveLipSyncJob(id, owner)
    await expect(reserveLipSyncJob(id2, owner)).rejects.toMatchObject({ code: '23505' })
    expect(await balance()).toBe(100 - LIP_SYNC_CREDIT_COST)
    expect(await findLipSyncJob(id2, owner)).toBeNull()
  })
  it('keeps jobs isolated by account', async () => {
    await reserveLipSyncJob(id, owner)
    expect(await findLipSyncJob(id, other)).toBeNull()
    expect(await latestLipSyncJob(other)).toBeNull()
  })
  it('refunds an upstream failure exactly once, including repeated status requests', async () => {
    await reserveLipSyncJob(id, owner)
    await attachLipSyncProvider(id, 'fal-123')
    await Promise.all([failLipSyncJob(id, 'No face found'), failLipSyncJob(id, 'No face found')])
    expect(await balance()).toBe(100)
    expect((await findLipSyncJob(id, owner))?.status).toBe('failed')
  })
  it('completes and records usage once without another debit; completed jobs cannot be refunded', async () => {
    await reserveLipSyncJob(id, owner)
    await attachLipSyncProvider(id, 'fal-123')
    await Promise.all([finishLipSyncJob(id, 'https://v3.fal.media/result.mp4'), finishLipSyncJob(id, 'https://v3.fal.media/result.mp4')])
    await failLipSyncJob(id, 'Late duplicate failure')
    expect(await balance()).toBe(100 - LIP_SYNC_CREDIT_COST)
    expect((await findLipSyncJob(id, owner))?.status).toBe('completed')
    expect((await state.db!.query('SELECT * FROM api_usage')).rows).toHaveLength(1)
    expect((await state.db!.query('SELECT * FROM credit_transactions')).rows).toHaveLength(1)
  })
  it('keeps an ambiguous submission reserved and blocks new submissions for operator reconciliation', async () => {
    await reserveLipSyncJob(id, owner)
    await markLipSyncUnknown(id)
    expect((await latestLipSyncJob(owner))?.status).toBe('unknown')
    expect(await balance()).toBe(100 - LIP_SYNC_CREDIT_COST)
    await expect(reserveLipSyncJob(id2, owner)).rejects.toMatchObject({ code: '23505' })
  })
})
