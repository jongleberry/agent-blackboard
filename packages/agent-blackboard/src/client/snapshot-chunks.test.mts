import { createHash, randomUUID } from 'node:crypto'
import { open, readFile, readdir, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, dirname, join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { createCleanupToken, writeSnapshotMarker } from './snapshot-artifact-ownership.mjs'
import { cleanupSnapshotPartitions } from './snapshot-partition-cleanup.mjs'
import { partitionSnapshot } from './snapshot-partitions.mjs'
import type { SnapshotOversizedSession, SnapshotPartitionOptions } from './snapshot-types.mjs'

type Row = Record<string, any>
const cleanups: Array<() => Promise<void>> = []

afterEach(async () => {
  await Promise.all(cleanups.splice(0).map((cleanup) => cleanup()))
})

function session(id: string, day: number): Row {
  return {
    id,
    parentSessionId: null,
    agent: 'agent',
    version: '1',
    createdAt: `2026-01-0${day}T00:00:00.000Z`,
    lastEntryAt: null,
    archivedAt: null,
    data: {},
  }
}

function entries(id: string, day: number, count: number, payload: number): Row[] {
  return Array.from({ length: count }, (_, index) => ({
    type: 'entry',
    entry: {
      sessionId: id,
      createdAt: `2026-01-0${day}T00:00:0${index}.000Z`,
      data: { index, text: 'x'.repeat(payload) },
    },
  }))
}

function records(big: Row[], small: Row[]): Row[] {
  const all = [
    { type: 'session', session: session('small', 1) },
    ...small,
    { type: 'session', session: session('big', 2) },
    ...big,
  ]
  return [
    ...all,
    {
      type: 'manifest',
      manifest: {
        schemaVersion: 1,
        status: 'complete',
        createdAt: '2026-01-01T00:00:00.000Z',
        completedAt: '2026-01-01T00:01:00.000Z',
        selection: { archived: false },
        counts: { sessions: 2, entries: big.length + small.length, records: all.length + 1 },
        ordering: {
          sessions: 'createdAt ascending',
          entries: 'createdAt ascending within session',
        },
        consistency: 'best-effort',
      },
    },
  ]
}

async function partition(
  rows: Row[],
  options: Partial<SnapshotPartitionOptions>,
): Promise<Awaited<ReturnType<typeof partitionSnapshot>>> {
  const path = join(tmpdir(), `agent-blackboard-snapshot-${randomUUID()}.jsonl`)
  await writeFile(path, `${rows.map((row) => JSON.stringify(row)).join('\n')}\n`, { mode: 0o400 })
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

async function rowsOf(path: string): Promise<Row[]> {
  return (await readFile(path, 'utf8'))
    .trim()
    .split('\n')
    .map((line) => JSON.parse(line) as Row)
}

function bigEntries(): Row[] {
  return entries('big', 2, 8, 100)
}

function only(oversized: SnapshotOversizedSession[]): SnapshotOversizedSession {
  expect(oversized).toHaveLength(1)
  return oversized[0]!
}

const SMALL = entries('small', 1, 1, 5)

describe.each([
  {
    name: 'raw',
    options: {} as Partial<SnapshotPartitionOptions>,
    entryOf: (row: Row) => row.entry as Row | undefined,
  },
  {
    name: 'digest',
    options: { digest: true } as Partial<SnapshotPartitionOptions>,
    entryOf: (row: Row) => (row.type === undefined ? row : undefined),
  },
])('chunking an oversized session ($name)', ({ options, entryOf }) => {
  it('writes ordered chunks that each fit maxBytes and keep partitions unchanged', async () => {
    const result = await partition(records(bigEntries(), SMALL), { ...options, maxBytes: 1500 })
    expect(result.partitions).toHaveLength(1)
    expect(result.partitions[0]!.counts.sessions).toBe(1)
    const item = only(result.oversized)
    expect(item).toMatchObject({ sessionId: 'big', entries: 8, chunked: true })
    expect(item.chunks.length).toBeGreaterThan(1)
    const seen: Row[] = []
    for (const chunk of item.chunks) {
      const info = await stat(chunk.path)
      expect(info.size).toBeLessThanOrEqual(1500)
      expect(info.size).toBe(chunk.counts.bytes)
      expect(info.mode & 0o777).toBe(0o400)
      expect(dirname(chunk.path)).toBe(result.directory)
      expect(basename(chunk.path)).toMatch(/^(partition|digest)-oversized-1-\d+\.jsonl$/)
      expect(chunk.total).toBe(item.chunks.length)
      expect(chunk.checksum.value).toBe(
        createHash('sha256')
          .update(await readFile(chunk.path))
          .digest('hex'),
      )
      const rows = await rowsOf(chunk.path)
      const mine = rows.map(entryOf).filter((row): row is Row => row !== undefined)
      expect(mine).toHaveLength(chunk.counts.entries)
      expect(chunk.counts.sessions).toBe(1)
      expect(JSON.stringify(rows.filter((row) => row.type === 'session'))).toContain('"big"')
      expect(rows.filter((row) => row.type === 'session')).toHaveLength(1)
      const last = rows.at(-1)!
      expect(last.chunk ?? last.manifest.chunk).toEqual({ index: chunk.index, total: chunk.total })
      expect(chunk.manifest.chunk).toEqual({ index: chunk.index, total: chunk.total })
      if (last.type === 'manifest') expect(last.manifest).toEqual(chunk.manifest)
      seen.push(...mine)
    }
    expect(item.chunks.map((chunk) => chunk.index)).toEqual(
      item.chunks.map((_, index) => index + 1),
    )
    expect(item.chunks.reduce((sum, chunk) => sum + chunk.counts.entries, 0)).toBe(8)
    expect(seen.map((row) => (row.data as Row).index)).toEqual([0, 1, 2, 3, 4, 5, 6, 7])
    expect(seen.map((row) => row.createdAt)).toEqual(bigEntries().map((row) => row.entry.createdAt))
  })

  it('fits exactly at the byte boundary and splits further one byte below it', async () => {
    const roomy = await partition(records(bigEntries(), SMALL), { ...options, maxBytes: 1500 })
    const largest = Math.max(...only(roomy.oversized).chunks.map((chunk) => chunk.counts.bytes))
    const exact = await partition(records(bigEntries(), SMALL), { ...options, maxBytes: largest })
    expect(only(exact.oversized).chunks).toHaveLength(only(roomy.oversized).chunks.length)
    expect(Math.max(...only(exact.oversized).chunks.map((chunk) => chunk.counts.bytes))).toBe(
      largest,
    )
    const tight = await partition(records(bigEntries(), SMALL), {
      ...options,
      maxBytes: largest - 1,
    })
    const sizes = only(tight.oversized).chunks.map((chunk) => chunk.counts.bytes)
    expect(Math.max(...sizes)).toBeLessThan(largest)
    expect(sizes.length).toBeGreaterThanOrEqual(only(roomy.oversized).chunks.length)
  })

  it('writes no file and reports chunked:false when one entry cannot fit', async () => {
    const mixed = bigEntries()
    mixed[3] = entries('big', 2, 1, 4000)[0]!
    ;(mixed[3]!.entry as Row).createdAt = '2026-01-02T00:00:03.000Z'
    const result = await partition(records(mixed, SMALL), { ...options, maxBytes: 1500 })
    expect(only(result.oversized)).toMatchObject({
      sessionId: 'big',
      entries: 8,
      chunked: false,
      chunks: [],
    })
    expect((await readdir(result.directory)).filter((name) => name.includes('oversized'))).toEqual(
      [],
    )
  })

  it('reports an oversized session with no entries as unchunked', async () => {
    const result = await partition(records([], SMALL), { ...options, maxBytes: 100 })
    // digest output drops a session with no entries; raw keeps it
    const expected = options.digest
      ? [['small', false]]
      : [
          ['small', false],
          ['big', false],
        ]
    expect(result.oversized.map((item) => [item.sessionId, item.chunked])).toEqual(expected)
  })

  it('removes chunk files with the partition directory on cleanup', async () => {
    const result = await partition(records(bigEntries(), SMALL), { ...options, maxBytes: 1500 })
    const names = await readdir(result.directory)
    expect(names.filter((name) => name.includes('-oversized-')).length).toBeGreaterThan(1)
    expect(names.some((name) => name.endsWith('.tmp'))).toBe(false)
    const token = result.cleanupToken
    await cleanupSnapshotPartitions({ directory: result.directory, cleanupToken: token })
    await expect(stat(result.directory)).rejects.toThrow('ENOENT')
  })
})

it('numbers each oversized session separately', async () => {
  const rows = records(bigEntries(), entries('small', 1, 8, 100))
  const result = await partition(rows, { digest: true, maxBytes: 1500 })
  expect(result.partitions).toEqual([])
  expect(result.oversized.map((item) => item.sessionId)).toEqual(['small', 'big'])
  const names = result.oversized.flatMap((item) => item.chunks.map((chunk) => basename(chunk.path)))
  expect(new Set(names).size).toBe(names.length)
  expect(names[0]).toMatch(/^digest-oversized-1-1\.jsonl$/)
  expect(names.at(-1)).toMatch(/^digest-oversized-2-\d+\.jsonl$/)
})
