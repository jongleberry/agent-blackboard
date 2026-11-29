import { randomUUID } from 'node:crypto'
import { open, readFile, readdir, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { digestBytes, filterFrom, renderSession } from './snapshot-digest.mjs'
import { createCleanupToken, writeSnapshotMarker } from './snapshot-artifact-ownership.mjs'
import { cleanupSnapshotPartitions } from './snapshot-partition-cleanup.mjs'
import { partitionSnapshot } from './snapshot-partitions.mjs'
import type { SnapshotPartitionOptions } from './snapshot-types.mjs'

const FIXTURE = new URL('../__tests__/fixtures/digest-snapshot.jsonl', import.meta.url)
const cleanups: Array<() => Promise<void>> = []

afterEach(async () => {
  await Promise.all(cleanups.splice(0).map((cleanup) => cleanup()))
})

async function partition(options: Partial<SnapshotPartitionOptions> = {}) {
  const path = join(tmpdir(), `agent-blackboard-snapshot-${randomUUID()}.jsonl`)
  await writeFile(path, await readFile(FIXTURE), { mode: 0o400 })
  const cleanupToken = createCleanupToken()
  const file = await open(path, 'r')
  await writeSnapshotMarker(path, file, cleanupToken)
  await file.close()
  cleanups.push(async () => {
    await cleanupSnapshotPartitions({ path, cleanupToken }).catch(() => undefined)
  })
  const result = await partitionSnapshot({ path, cleanupToken, ...options })
  cleanups.push(async () => {
    await cleanupSnapshotPartitions({ directory: result.directory, cleanupToken }).catch(
      () => undefined,
    )
  })
  return result
}

async function lines(path: string): Promise<Record<string, any>[]> {
  return (await readFile(path, 'utf8'))
    .trim()
    .split('\n')
    .map((line) => JSON.parse(line))
}

/** Entry lines of digest files, each tagged with the sessionId of its preceding session line. */
function entriesOf(all: Record<string, any>[]): Record<string, any>[] {
  const rows: Record<string, any>[] = []
  let sessionId: string | undefined
  for (const row of all) {
    if (row.type === 'session') sessionId = row.sessionId
    else if (row.type === undefined) {
      if (sessionId === undefined) throw new Error('entry before any session line')
      rows.push({ sessionId, ...row })
    }
  }
  return rows
}

async function digestRows(options: Partial<SnapshotPartitionOptions>) {
  const result = await partition({ digest: true, ...options })
  const all = (await Promise.all(result.partitions.map((p) => lines(p.path)))).flat()
  return { result, rows: entriesOf(all), all }
}

describe('defaults', () => {
  it('writes unchanged raw partition files when no new option is set', async () => {
    const result = await partition()
    const raw = (await readFile(FIXTURE, 'utf8')).trim().split('\n')
    const manifest = JSON.parse(raw.pop()!)
    expect(result.partitions).toHaveLength(1)
    expect(result.partitions[0]!.path.endsWith('/partition-1.jsonl')).toBe(true)
    expect(await readFile(result.partitions[0]!.path, 'utf8')).toBe(
      `${raw.join('\n')}\n${JSON.stringify({ type: 'manifest', manifest: manifest.manifest })}\n`,
    )
    expect(filterFrom({ digest: false })).toBeUndefined()
  })
})

describe('digest', () => {
  it('writes header, one compact line per entry, and a counted summary', async () => {
    const { result, rows } = await digestRows({})
    const [partitionResult] = result.partitions
    expect(result.partitions).toHaveLength(1)
    expect(partitionResult!.path.endsWith('/digest-1.jsonl')).toBe(true)
    const all = await lines(partitionResult!.path)
    expect(all[0]).toEqual({ type: 'digest', format: 1, since: null, repository: null })
    expect(all.at(-1)).toEqual({ type: 'digest-summary', sessions: 4, entries: 6 })
    expect(rows).toHaveLength(6)
    expect(all.filter((row) => row.type === 'session')).toEqual([
      {
        type: 'session',
        sessionId: 'sess-a',
        parentSessionId: null,
        agent: 'claude-code',
        lastEntryAt: '2026-02-01T01:00:00.000Z',
        repositories: ['jongleberry/alpha'],
      },
      {
        type: 'session',
        sessionId: 'sess-b',
        parentSessionId: 'sess-a',
        agent: 'claude-code',
        lastEntryAt: '2026-02-03T00:00:00.000Z',
        repositories: null,
      },
      {
        type: 'session',
        sessionId: 'sess-c',
        parentSessionId: null,
        agent: 'claude-code',
        lastEntryAt: null,
        repositories: null,
      },
      {
        type: 'session',
        sessionId: 'sess-d',
        parentSessionId: null,
        agent: 'claude-code',
        lastEntryAt: '2026-02-05T00:20:00.000Z',
        repositories: ['jongleberry/beta'],
      },
    ])
    expect(Object.keys(all[2]!)).toEqual(['createdAt', 'schemaId', 'data'])
    expect(Object.keys(all[3]!)).toEqual(['createdAt', 'data'])
    expect(rows[0]).toEqual({
      sessionId: 'sess-a',
      createdAt: '2026-02-01T00:30:00.000Z',
      schemaId: 'friction.v1',
      data: expect.objectContaining({ friction: 'ci:lockfile-drift' }),
    })
    expect(JSON.stringify(all)).not.toContain('session metadata the reader does not need')
    expect(partitionResult!.counts).toMatchObject({ sessions: 4, entries: 6 })
  })

  it('removes digest files and the directory on cleanup', async () => {
    const result = await partition({ digest: true })
    expect(await readdir(result.directory)).toContain('digest-1.jsonl')
    await cleanupSnapshotPartitions({
      directory: result.directory,
      cleanupToken: result.cleanupToken,
    })
    await expect(readdir(result.directory)).rejects.toThrow()
  })

  it('splits digest partitions by session count with a header and summary in each', async () => {
    const result = await partition({ digest: true, maxSessions: 1 })
    expect(result.partitions).toHaveLength(4)
    for (const [index, item] of result.partitions.entries()) {
      expect(item.path.endsWith(`/digest-${index + 1}.jsonl`)).toBe(true)
      const all = await lines(item.path)
      expect(all[0]!.type).toBe('digest')
      expect(all.at(-1)!.type).toBe('digest-summary')
      expect(all.at(-1)!.sessions).toBe(1)
    }
  })

  it('counts the header against maxBytes and lists a session that cannot fit as oversized', async () => {
    const tooSmall = await partition({ digest: true, maxBytes: 60 })
    expect(tooSmall.partitions).toEqual([])
    expect(tooSmall.oversized).toHaveLength(4)
    const all = await partition({ digest: true })
    expect(all.partitions[0]!.counts.bytes).toBeLessThan(2634)
  })
})

describe('since', () => {
  it('drops a session whose lastEntryAt equals since and keeps one a millisecond later', async () => {
    const equal = await digestRows({ since: '2026-02-03T00:00:00.000Z' })
    expect(equal.rows.map((row) => row.sessionId)).toEqual(['sess-c', 'sess-d'])
    const before = await digestRows({ since: '2026-02-02T23:59:59.999Z' })
    expect(before.rows.map((row) => row.sessionId)).toEqual([
      'sess-b',
      'sess-b',
      'sess-c',
      'sess-d',
    ])
    const header = (await lines(before.result.partitions[0]!.path))[0]
    expect(header!.since).toBe('2026-02-02T23:59:59.999Z')
  })

  it('falls back to createdAt when the session has no lastEntryAt', async () => {
    const { rows } = await digestRows({ since: '2026-02-04T00:00:00.000Z' })
    expect(rows.map((row) => row.sessionId)).toEqual(['sess-d'])
  })

  it('rejects values that are not ISO-8601 timestamps', async () => {
    await expect(partition({ since: 'yesterday' })).rejects.toThrow('ISO-8601')
    expect(() => filterFrom({ since: '2026-13-45T00:00:00Z' })).toThrow('ISO-8601')
  })
})

describe('repository', () => {
  it('keeps entries tagged on the entry or the session, case-insensitively, and drops the rest', async () => {
    const { rows, result } = await digestRows({ repository: 'JONGLEBERRY/alpha' })
    expect(rows.map((row) => [row.sessionId, row.createdAt])).toEqual([
      ['sess-a', '2026-02-01T00:30:00.000Z'],
      ['sess-a', '2026-02-01T01:00:00.000Z'],
      ['sess-b', '2026-02-03T00:00:00.000Z'],
    ])
    const all = await lines(result.partitions[0]!.path)
    expect(all.at(-1)).toEqual({ type: 'digest-summary', sessions: 2, entries: 3 })
    expect(all[0]!.repository).toBe('JONGLEBERRY/alpha')
  })

  it('merges entry and session tags without duplicates', async () => {
    const { rows } = await digestRows({ repository: 'jongleberry/beta' })
    expect(rows).toHaveLength(1)
    expect(rows[0]!.sessionId).toBe('sess-d')
  })

  it('writes raw filtered partitions when digest is off', async () => {
    const result = await partition({ repository: 'jongleberry/alpha' })
    const all = await lines(result.partitions[0]!.path)
    expect(result.partitions[0]!.path.endsWith('/partition-1.jsonl')).toBe(true)
    expect(all.map((row) => row.type)).toEqual([
      'session',
      'entry',
      'entry',
      'session',
      'entry',
      'manifest',
    ])
    expect(all.at(-1)!.manifest.counts).toEqual({ sessions: 2, entries: 3, records: 6 })
  })

  it('rejects values that are not owner/name', async () => {
    await expect(partition({ repository: 'alpha' })).rejects.toThrow('owner/name')
  })
})

describe('empty results', () => {
  it('produces no partition files when every entry is filtered out, and still cleans up', async () => {
    const result = await partition({ digest: true, repository: 'jongleberry/missing' })
    expect(result.partitions).toEqual([])
    expect(await readdir(result.directory)).toEqual(['.agent-blackboard-partition-owner'])
    await cleanupSnapshotPartitions({
      directory: result.directory,
      cleanupToken: result.cleanupToken,
    })
    await expect(readdir(result.directory)).rejects.toThrow()
  })
})

describe('digestBytes', () => {
  it('matches the bytes of the digest entry lines and shrinks the export', async () => {
    const raw = await readFile(FIXTURE, 'utf8')
    const result = await partition({ digest: true })
    const body = (await readFile(result.partitions[0]!.path, 'utf8'))
      .split('\n')
      .slice(1, -2)
      .map((line) => `${line}\n`)
      .join('')
    expect(digestBytes(raw)).toBe(Buffer.byteLength(body))
    expect(digestBytes(raw)).toBeLessThan(Buffer.byteLength(raw))
    expect(digestBytes(raw, { repository: 'jongleberry/alpha' })).toBeLessThan(digestBytes(raw))
    expect(digestBytes(raw, { since: '2030-01-01T00:00:00.000Z' })).toBe(0)
  })
})

describe('renderSession', () => {
  it('ignores malformed tags and never infers repositories', () => {
    const filter = filterFrom({ repository: 'jongleberry/alpha', digest: true })!
    const session = { id: 's', parentSessionId: null, createdAt: 'x', data: { repository: '' } }
    const entry = (data: Record<string, unknown>) => ({ sessionId: 's', createdAt: 'x', data })
    expect(
      renderSession(session, [entry({ repositories: [1, '', 'jongleberry/alpha'] })], filter),
    ).toMatchObject({ entries: 1 })
    expect(renderSession(session, [entry({ repositories: 'jongleberry/alpha' })], filter)).toBe(
      undefined,
    )
    expect(renderSession(session, [entry({ repository: 3 })], filter)).toBe(undefined)
  })
})

describe('digest shape', () => {
  it('is strictly smaller than the raw export and keeps entry data byte-for-byte', async () => {
    const raw = await readFile(FIXTURE, 'utf8')
    const result = await partition({ digest: true })
    const text = await readFile(result.partitions[0]!.path, 'utf8')
    expect(Buffer.byteLength(text)).toBeLessThan(Buffer.byteLength(raw))
    expect(digestBytes(raw)).toBeLessThan(Buffer.byteLength(raw))
    const rawEntries = raw
      .trim()
      .split('\n')
      .map((line) => JSON.parse(line))
      .filter((record) => record.type === 'entry')
    expect(rawEntries).toHaveLength(6)
    for (const record of rawEntries) expect(text).toContain(JSON.stringify(record.entry.data))
  })

  it('places every entry after a session line, in every partition', async () => {
    const result = await partition({ digest: true, maxSessions: 1 })
    for (const item of result.partitions) {
      const body = (await lines(item.path)).slice(1, -1)
      expect(body[0]!.type).toBe('session')
      expect(body.filter((row) => row.type === 'session')).toHaveLength(1)
      expect(entriesOf(body).length).toBe(body.length - 1)
    }
  })
})
