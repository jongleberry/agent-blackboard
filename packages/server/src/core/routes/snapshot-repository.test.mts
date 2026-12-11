import { beforeEach, describe, expect, it } from 'vitest'
import { MemoryBlackboardStore } from '../../store/memory.mjs'
import type { HandlerRequest } from '../types.mjs'
import { taggedFor } from './snapshot-repository.mjs'
import { streamSnapshot } from './snapshot-stream.mjs'
import { handleSnapshotRoute } from './snapshot.mjs'

const NOW = new Date('2026-01-01T00:00:00.000Z')

async function records(body: AsyncIterable<string | Uint8Array>): Promise<any[]> {
  let text = ''
  for await (const chunk of body) text += chunk.toString()
  return text
    .trim()
    .split('\n')
    .filter(Boolean)
    .map((line) => JSON.parse(line))
}

describe('snapshot repository filter', () => {
  let store: MemoryBlackboardStore
  let token: string
  let credId: string
  let tick: number

  beforeEach(async () => {
    tick = 0
    store = new MemoryBlackboardStore({ now: () => new Date(NOW.getTime() + tick++ * 1000) })
    const credential = await store.createCredential('test')
    token = credential.token
    credId = credential.record.id
  })

  async function session(id: string, data?: Record<string, unknown>): Promise<void> {
    await store.createSession({ credId, id, parentSessionId: null, agent: 'codex', version: '1' })
    if (data) await store.patchSession(credId, { sessionId: id, data })
  }

  async function entry(sessionId: string, data: Record<string, unknown>): Promise<void> {
    await store.appendEntry({ credId, sessionId, data })
  }

  function request(query: Record<string, string>): HandlerRequest {
    return {
      method: 'GET',
      path: '/snapshot',
      query,
      headers: { authorization: `Bearer ${token}` },
    }
  }

  it('matches either tag form on data, case-insensitively, and nothing else', () => {
    expect(taggedFor({ repositories: ['Owner/Repo'] }, 'owner/repo')).toBe(true)
    expect(taggedFor({ repository: 'OWNER/repo' }, 'owner/repo')).toBe(true)
    expect(taggedFor({ repositories: [1, 'other/repo'], repository: 'x/y' }, 'owner/repo')).toBe(
      false,
    )
    expect(taggedFor({ repositories: 'owner/repo' }, 'owner/repo')).toBe(false)
    expect(taggedFor({}, 'owner/repo')).toBe(false)
    expect(taggedFor(null, 'owner/repo')).toBe(false)
  })

  it('rejects a repository that is not owner/name', async () => {
    const response = await handleSnapshotRoute(request({ repository: 'not-a-repo' }), store)
    expect(response.status).toBe(400)
  })

  it('keeps sessions tagged on the session or any entry, whole, and echoes the selection', async () => {
    await session('array', { repositories: ['Owner/Repo'] })
    await entry('array', { note: 'untagged entry in a tagged session' })
    await session('legacy', { repository: 'owner/repo' })
    await session('entry-array')
    await entry('entry-array', { note: 'first, untagged' })
    await entry('entry-array', { repositories: ['owner/REPO'], note: 'tagged' })
    await entry('entry-array', { note: 'after the tag' })
    await session('entry-legacy')
    await entry('entry-legacy', { repository: 'Owner/Repo' })
    await session('other', { repositories: ['other/repo'] })
    await entry('other', { repositories: ['other/repo'] })
    await session('untagged')
    await entry('untagged', { note: 'nothing' })

    const response = await handleSnapshotRoute(
      request({ repository: 'Owner/Repo' }),
      store,
      () => NOW,
    )
    const lines = await records(response.body)
    const sessions = lines.filter((line) => line.type === 'session').map((line) => line.session.id)
    expect(sessions).toEqual(['array', 'legacy', 'entry-array', 'entry-legacy'])
    const entryArray = lines
      .filter((line) => line.type === 'entry' && line.entry.sessionId === 'entry-array')
      .map((line) => line.entry.data.note)
    expect(entryArray).toEqual(['first, untagged', 'tagged', 'after the tag'])
    const manifest = lines.at(-1).manifest
    expect(manifest.selection).toEqual({ archived: false, repository: 'Owner/Repo' })
    expect(manifest.counts).toEqual({ sessions: 4, entries: 5, records: 10 })
  })

  it('stays under the size limit however much other repositories have journaled', async () => {
    await session('mine', { repositories: ['owner/repo'] })
    await entry('mine', { note: 'small' })
    await session('noisy', { repositories: ['other/repo'] })
    for (let index = 0; index < 20; index += 1) {
      await entry('noisy', { repositories: ['other/repo'], note: 'x'.repeat(200) })
    }
    const limit = 2_000

    const unfiltered = await records(
      streamSnapshot(store, credId, { archived: false }, () => NOW, limit),
    )
    expect(unfiltered.at(-1)).toEqual({
      type: 'error',
      error: { code: 'snapshot_too_large', limitBytes: limit },
    })

    const filtered = await records(
      streamSnapshot(
        store,
        credId,
        { archived: false, repository: 'owner/repo' },
        () => NOW,
        limit,
      ),
    )
    expect(filtered.at(-1).type).toBe('manifest')
    expect(filtered.at(-1).manifest.counts.sessions).toBe(1)
  })

  it('reports a size error for an entry-tagged session that cannot fit', async () => {
    await session('big')
    await entry('big', { note: 'x'.repeat(500) })
    await entry('big', { repositories: ['owner/repo'] })
    const lines = await records(
      streamSnapshot(store, credId, { archived: false, repository: 'owner/repo' }, () => NOW, 400),
    )
    expect(lines.at(-1).error.code).toBe('snapshot_too_large')
  })
})
