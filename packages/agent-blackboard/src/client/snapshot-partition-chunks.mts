import { createHash } from 'node:crypto'
import { constants } from 'node:fs'
import { lstat, open, rename } from 'node:fs/promises'
import { join } from 'node:path'
import type { PartitionFormat } from './snapshot-digest.mjs'
import { assertExactFile, assertPartitionFile } from './snapshot-partition-copy.mjs'
import {
  countsFor,
  manifestFor,
  snapshotLine,
  type SnapshotBlock,
} from './snapshot-partition-format.mjs'
import { readLines, writeAll } from './snapshot-partition-io.mjs'
import type {
  SnapshotChunk,
  SnapshotManifest,
  SnapshotOversizedSession,
} from './snapshot-types.mjs'

export interface ChunkContext {
  manifest: SnapshotManifest
  directory: string
  maxBytes: number
  format: PartitionFormat
  assertOutput(): Promise<void>
}

type Position = { index: number; total: number }

async function* blockLines(block: SnapshotBlock): AsyncGenerator<string> {
  const file = await open(block.path, constants.O_RDONLY | constants.O_NOFOLLOW)
  try {
    const size = BigInt(block.bytes)
    const expected = { dev: BigInt(block.identity.dev), ino: BigInt(block.identity.ino), size }
    const message = 'staged snapshot block changed before publication'
    assertExactFile(await file.stat({ bigint: true }), expected, message)
    yield* readLines(file, undefined, undefined, size, 'staged snapshot block')
    assertExactFile(await file.stat({ bigint: true }), expected, message)
  } finally {
    await file.close()
  }
}

function chunkManifest(context: ChunkContext, entries: number, chunk: Position) {
  return { ...manifestFor(context.manifest, { sessions: 1, entries }), chunk }
}

function terminalFor(context: ChunkContext, entries: number, chunk: Position): string {
  const manifest = chunkManifest(context, entries, chunk)
  const block = { sessions: 1, entries, chunk }
  return context.format.trailer(block, snapshotLine({ type: 'manifest', manifest }))
}

/** Entries per chunk, or undefined when any single entry cannot fit a chunk by itself. The
 *  trailer is sized with the widest chunk numbers, so the real trailer never exceeds it. */
async function planChunks(
  context: ChunkContext,
  block: SnapshotBlock,
): Promise<number[] | undefined> {
  const widest = { index: block.entries, total: block.entries }
  const fits = (entries: number, size: number): boolean =>
    size + Buffer.byteLength(terminalFor(context, entries, widest)) <= context.maxBytes
  const plan: number[] = []
  let base = 0
  let entries = 0
  let size = 0
  let first = true
  for await (const line of blockLines(block)) {
    const bytes = Buffer.byteLength(line) + 1
    if (first) {
      first = false
      base = Buffer.byteLength(context.format.header) + bytes
      size = base
      continue
    }
    if (fits(entries + 1, size + bytes)) {
      entries += 1
      size += bytes
      continue
    }
    if (entries === 0) return undefined
    plan.push(entries)
    entries = 1
    size = base + bytes
    if (!fits(1, size)) return undefined
  }
  if (entries === 0) return undefined
  plan.push(entries)
  return plan
}

async function publishChunk(
  context: ChunkContext,
  lines: string[],
  chunk: Position,
  ordinal: number,
): Promise<SnapshotChunk> {
  const { directory, format } = context
  const entries = lines.length - 1
  const body = Buffer.from(
    format.header +
      lines.map((line) => `${line}\n`).join('') +
      terminalFor(context, entries, chunk),
  )
  const temporary = join(directory, `.oversized-${ordinal}-${chunk.index}.tmp`)
  await context.assertOutput()
  const file = await open(temporary, 'wx', 0o600)
  let identity
  try {
    await context.assertOutput()
    await writeAll(file, body)
    await file.sync()
    await file.chmod(0o400)
    await context.assertOutput()
    identity = await file.stat({ bigint: true })
  } finally {
    await file.close()
  }
  const staged = await lstat(temporary, { bigint: true })
  assertPartitionFile(staged, identity, 'staged partition changed before publication')
  const path = join(directory, `${format.prefix}-oversized-${ordinal}-${chunk.index}.jsonl`)
  await context.assertOutput()
  await rename(temporary, path)
  const published = await lstat(path, { bigint: true })
  assertPartitionFile(published, identity, 'partition changed during publication')
  await context.assertOutput()
  return {
    path,
    counts: countsFor({ sessions: 1, entries }, body.byteLength),
    checksum: { algorithm: 'sha256', value: createHash('sha256').update(body).digest('hex') },
    manifest: chunkManifest(context, entries, chunk),
    ...chunk,
  }
}

/** Writes one oversized session as byte-bounded chunk files, all or none: when a single entry
 *  cannot fit, no file is written and the session is reported unchunked. */
export async function writeChunks(
  context: ChunkContext,
  block: SnapshotBlock,
  ordinal: number,
): Promise<SnapshotOversizedSession> {
  const summary = { sessionId: block.sessionId, entries: block.entries, bytes: block.bytes }
  const plan = await planChunks(context, block)
  if (!plan) return { ...summary, chunked: false, chunks: [] }
  const chunks: SnapshotChunk[] = []
  let session = ''
  let lines: string[] = []
  let first = true
  for await (const line of blockLines(block)) {
    if (first) {
      first = false
      session = line
      lines = [session]
      continue
    }
    lines.push(line)
    if (lines.length - 1 === plan[chunks.length]) {
      const index = chunks.length + 1
      chunks.push(await publishChunk(context, lines, { index, total: plan.length }, ordinal))
      lines = [session]
    }
  }
  return { ...summary, chunked: true, chunks }
}
