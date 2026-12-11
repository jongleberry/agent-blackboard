import type { BlackboardStore } from '../../store/store.mjs'
import { closeEntries, openEntries, type PrefetchedSession } from './snapshot-prefetch.mjs'

/** The `owner/name` form `snapshot_partition --repository` accepts. */
export const REPOSITORY = /^[A-Za-z0-9._-]+\/[A-Za-z0-9._-]+$/

/**
 * True when `data` is tagged for `key` (already lowercased) through `data.repositories` (array) or
 * `data.repository` (string), case-insensitive. Mirrors the tag rule `snapshot_partition` applies
 * client-side, so an export filtered here never drops an entry that partition would keep.
 */
export function taggedFor(data: unknown, key: string): boolean {
  if (typeof data !== 'object' || data === null) return false
  const { repositories, repository } = data as Record<string, unknown>
  if (typeof repository === 'string' && repository.toLowerCase() === key) return true
  return (
    Array.isArray(repositories) &&
    repositories.some((tag) => typeof tag === 'string' && tag.toLowerCase() === key)
  )
}

/**
 * Keeps a session whose data or any entry is tagged for `key`, with all its entries from the
 * start. An untagged session's entries are scanned without being held in memory; on the first
 * tagged entry the scan stops and the entries are read again from the start. Returns undefined,
 * with the iterator exhausted, when nothing in the session is tagged.
 */
export async function selectForRepository(
  store: BlackboardStore,
  credId: string,
  prefetched: PrefetchedSession,
  key: string,
): Promise<PrefetchedSession | undefined> {
  if (taggedFor(prefetched.session.data, key)) return prefetched
  let next = prefetched.first
  while (!next.done) {
    if (taggedFor(next.value.data, key)) {
      await closeEntries(prefetched.entries)
      const entries = openEntries(store, credId, prefetched.session)
      return { session: prefetched.session, entries, first: await entries.next() }
    }
    next = await prefetched.entries.next()
  }
  return undefined
}
