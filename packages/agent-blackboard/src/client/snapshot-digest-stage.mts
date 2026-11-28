import { open } from 'node:fs/promises'
import { join } from 'node:path'
import { renderSession, type SnapshotFilter } from './snapshot-digest.mjs'
import type { SnapshotBlock } from './snapshot-partition-format.mjs'
import { writeAll } from './snapshot-partition-io.mjs'
import { assertDirectoryIdentity, type Identity } from './snapshot-artifact-removal.mjs'

export interface PendingSession {
  session: Record<string, unknown>
  entries: Record<string, unknown>[]
  ordinal: number
}

/** Stages one filtered session as a private block file, or returns undefined when nothing is left. */
export async function stageFilteredSession(
  directory: string,
  directoryIdentity: Identity,
  pending: PendingSession,
  filter: SnapshotFilter,
): Promise<SnapshotBlock | undefined> {
  const rendered = renderSession(pending.session, pending.entries, filter)
  if (!rendered) return undefined
  const path = join(directory, `session-${pending.ordinal}.jsonl`)
  const label = 'snapshot staging directory'
  await assertDirectoryIdentity(directory, directoryIdentity, label)
  const file = await open(path, 'wx', 0o600)
  try {
    await assertDirectoryIdentity(directory, directoryIdentity, label)
    const bytes = Buffer.from(rendered.lines.join(''))
    await writeAll(file, bytes)
    await file.sync()
    const identity = await file.stat({ bigint: true })
    return {
      sessionId: pending.session.id as string,
      path,
      identity: { dev: String(identity.dev), ino: String(identity.ino) },
      bytes: bytes.byteLength,
      sessions: 1,
      entries: rendered.entries,
    }
  } finally {
    await file.close()
  }
}
