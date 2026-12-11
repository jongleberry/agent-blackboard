import { snapshotLine } from './snapshot-partition-format.mjs'
import type { SnapshotPartitionOptions } from './snapshot-types.mjs'

/** Validated, normalized form of the opt-in `since`, `repository`, and `digest` options. */
export interface SnapshotFilter {
  since?: { raw: string; time: number }
  repository?: { raw: string; key: string }
  digest: boolean
}

/** How one partition file is framed: its name prefix, optional header, and terminal line. */
export interface PartitionFormat {
  prefix: string
  header: string
  trailer(
    counts: { sessions: number; entries: number; chunk?: { index: number; total: number } },
    manifestLine: string,
  ): string
}

type Obj = Record<string, unknown>

/** The `owner/name` form a repository filter accepts. */
export const REPOSITORY = /^[A-Za-z0-9._-]+\/[A-Za-z0-9._-]+$/

/** Returns undefined when no filtering option is set, so output stays byte-identical. */
export function filterFrom(
  options: Pick<SnapshotPartitionOptions, 'since' | 'repository' | 'digest'>,
): SnapshotFilter | undefined {
  const { since, repository } = options
  const digest = options.digest === true
  if (since === undefined && repository === undefined && !digest) return undefined
  const filter: SnapshotFilter = { digest }
  if (since !== undefined) {
    const time = Date.parse(since)
    if (!/^\d{4}-\d{2}-\d{2}T/.test(since) || !Number.isFinite(time))
      throw new Error('since must be an ISO-8601 timestamp')
    filter.since = { raw: since, time }
  }
  if (repository !== undefined) {
    if (!REPOSITORY.test(repository)) throw new Error('repository must be owner/name')
    filter.repository = { raw: repository, key: repository.toLowerCase() }
  }
  return filter
}

function tagsOf(data: Obj): string[] {
  const tags: string[] = []
  if (Array.isArray(data.repositories))
    for (const tag of data.repositories) if (typeof tag === 'string' && tag) tags.push(tag)
  if (typeof data.repository === 'string' && data.repository) tags.push(data.repository)
  return tags
}

function mergeTags(entry: Obj, session: Obj): string[] {
  const seen = new Set<string>()
  return [...tagsOf(entry), ...tagsOf(session)].filter((tag) => {
    const key = tag.toLowerCase()
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

/**
 * Renders one session as partition lines, or none when nothing is left to read. A session is
 * kept only when `lastEntryAt ?? createdAt` is strictly after `since` (equal is dropped). An entry
 * counts as tagged for `repository` when the entry or its session is tagged (case-insensitive);
 * an untagged entry in an untagged session is dropped, and tags are never inferred. Sessions with
 * no kept entries are dropped.
 */
export function renderSession(
  session: Obj,
  entries: Obj[],
  filter: SnapshotFilter,
): { lines: string[]; entries: number } | undefined {
  if (sinceExcludes(session, filter)) return undefined
  const kept = entries
    .map((entry) => ({ entry, tags: mergeTags(entry.data as Obj, session.data as Obj) }))
    .filter(
      ({ tags }) =>
        !filter.repository || tags.some((tag) => tag.toLowerCase() === filter.repository!.key),
    )
  if (kept.length === 0) return undefined
  const sessionTags = mergeTags({}, session.data as Obj)
  const lines = filter.digest
    ? [
        snapshotLine({
          type: 'session',
          sessionId: session.id,
          parentSessionId: session.parentSessionId,
          agent: session.agent,
          lastEntryAt: session.lastEntryAt ?? null,
          repositories: sessionTags.length > 0 ? sessionTags : null,
        }),
        ...kept.map(({ entry }) =>
          snapshotLine({
            createdAt: entry.createdAt,
            ...(typeof entry.schemaId === 'string' ? { schemaId: entry.schemaId } : {}),
            data: entry.data,
          }),
        ),
      ]
    : [
        snapshotLine({ type: 'session', session }),
        ...kept.map(({ entry }) => snapshotLine({ type: 'entry', entry })),
      ]
  return { lines, entries: kept.length }
}

/** True when `since` drops this session, so its entries need not be kept while staging. */
export function sinceExcludes(session: Obj, filter: SnapshotFilter): boolean {
  if (!filter.since) return false
  const last = (session.lastEntryAt ?? session.createdAt) as string
  return !(Date.parse(last) > filter.since.time)
}

/** Frames digest files (`digest-N.jsonl`); raw or unfiltered output keeps today's framing. */
export function formatFor(filter: SnapshotFilter | undefined): PartitionFormat {
  if (!filter?.digest)
    return { prefix: 'partition', header: '', trailer: (_counts, manifestLine) => manifestLine }
  return {
    prefix: 'digest',
    header: snapshotLine({
      type: 'digest',
      format: 1,
      since: filter.since?.raw ?? null,
      repository: filter.repository?.raw ?? null,
    }),
    trailer: ({ sessions, entries, chunk }) =>
      snapshotLine({ type: 'digest-summary', sessions, entries, ...(chunk ? { chunk } : {}) }),
  }
}

/** Bytes the digest lines of a parsed snapshot JSONL would occupy, before partition framing. */
export function digestBytes(
  jsonl: string,
  options: Pick<SnapshotPartitionOptions, 'since' | 'repository'> = {},
): number {
  const filter = filterFrom({ ...options, digest: true })!
  let total = 0
  let session: Obj | undefined
  let entries: Obj[] = []
  const flush = (): void => {
    if (!session) return
    const rendered = renderSession(session, entries, filter)
    for (const line of rendered?.lines ?? []) total += Buffer.byteLength(line)
  }
  for (const line of jsonl.split('\n')) {
    if (!line) continue
    const record = JSON.parse(line) as { type: string; session?: Obj; entry?: Obj }
    if (record.type === 'session') {
      flush()
      session = record.session
      entries = []
    } else if (record.type === 'entry') entries.push(record.entry!)
  }
  flush()
  return total
}
