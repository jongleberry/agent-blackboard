/** Exact filters accepted by the immutable bulk snapshot endpoint. */
export interface SnapshotSelection {
  agent?: string
  version?: string
  parentSessionId?: string | null
  data?: Record<string, unknown>
  dataArrayContains?: Record<string, string>
  inactiveForHours?: number
  /**
   * `owner/name`. Keeps only sessions tagged for it on the session or on any of its entries, through
   * `data.repositories` (array) or `data.repository` (string), case-insensitive: the sessions
   * `partition`'s `repository` can keep entries from. Each kept session carries all its entries.
   */
  repository?: string
}

export interface SnapshotCounts {
  sessions: number
  entries: number
  records: number
  bytes: number
}

/** Terminal record emitted by a completed `GET /snapshot` export. */
export interface SnapshotManifest {
  schemaVersion: 1
  status: 'complete'
  createdAt: string
  completedAt: string
  selection: SnapshotSelection & { archived: false }
  counts: Omit<SnapshotCounts, 'bytes'>
  ordering: { sessions: 'createdAt ascending'; entries: 'createdAt ascending within session' }
  consistency: 'best-effort'
}

export interface SnapshotExportOptions {
  /** New absolute destination; omitted creates a private file under the system temp directory. */
  path?: string
  selection?: SnapshotSelection
}

export interface SnapshotExportResult {
  path: string
  counts: SnapshotCounts
  checksum: SnapshotChecksum
  manifest: SnapshotManifest
  /** Capability required to partition or clean up an export created by the client. */
  cleanupToken?: string | undefined
}

export interface SnapshotChecksum {
  algorithm: 'sha256'
  value: string
}

/** Verification metadata returned by `Snapshots.export` and accepted by `partition`. */
export interface SnapshotVerification {
  checksum?: SnapshotChecksum
  counts?: SnapshotCounts
}

export interface SnapshotPartitionOptions extends SnapshotVerification {
  /** A generated temporary snapshot returned by `Snapshots.export` without `path`. */
  path: string
  /** Capability returned by the generated snapshot export. */
  cleanupToken?: string | undefined
  /** Maximum whole sessions in one partition. Defaults to 25. */
  maxSessions?: number
  /** Maximum bytes in one partition. Defaults to 1 MiB. */
  maxBytes?: number
  /**
   * ISO-8601 cursor. Keeps only sessions whose `lastEntryAt ?? createdAt` is strictly after it
   * (equal is dropped). Opt-in; with no filter option the output is unchanged.
   */
  since?: string
  /**
   * `owner/name`. Keeps only entries tagged for it through `data.repositories` (array) or
   * `data.repository` (string), case-insensitive. An entry counts as tagged when the entry OR its
   * session carries the tag; an untagged entry in an untagged session is dropped. Tags are never
   * inferred. Sessions left with no entries are dropped. Opt-in.
   */
  repository?: string
  /**
   * Writes compact `digest-N.jsonl` files instead of raw records: a header line, then each kept
   * session as a session line (`sessionId`, `parentSessionId`, `agent`, the session's own
   * `repositories` or null) followed by its entries (`createdAt`, optional `schemaId`, and the
   * entry `data` unchanged), and a `digest-summary` line with the counts. A session never splits
   * across partitions. Cite an entry by the preceding session line's `sessionId` plus its
   * `createdAt`. Digest files live in the same owned directory, so cleanup removes them. Opt-in.
   */
  digest?: boolean
}

export interface SnapshotPartition {
  path: string
  counts: SnapshotCounts
  checksum: SnapshotChecksum
  manifest: SnapshotManifest
}

/** One byte-bounded file holding a contiguous run of one oversized session's entries. */
export interface SnapshotChunk extends SnapshotPartition {
  /** The chunk file's own manifest record, including its position. */
  manifest: SnapshotManifest & { chunk: { index: number; total: number } }
  /** 1-based position of this chunk within its session. */
  index: number
  /** Number of chunk files the session was split into. */
  total: number
}

/** A session left out of every partition because it alone exceeds `maxBytes`. */
export interface SnapshotOversizedSession {
  sessionId: string
  entries: number
  /** The session's size in the partition format, without the partition header and trailer. */
  bytes: number
  /** True when the session was written as `chunks`; false when one entry cannot fit in `maxBytes`. */
  chunked: boolean
  /** Files holding the session's entries in order, each with the session line; empty unless chunked. */
  chunks: SnapshotChunk[]
}

export interface SnapshotPartitionResult {
  directory: string
  partitions: SnapshotPartition[]
  /** Sessions too large for one partition, written alone as chunk files; when `chunked` is false read the session with `entry_get`. */
  oversized: SnapshotOversizedSession[]
  /** Capability required to clean up this generated partition directory. */
  cleanupToken: string
}

export interface SnapshotCleanupOptions {
  /** A generated temporary snapshot returned by `Snapshots.export` without `path`. */
  path?: string
  /** A generated temporary partition directory returned by `Snapshots.partition`. */
  directory?: string
  /** Capability returned by the generated snapshot export/partition. */
  cleanupToken?: string | undefined
}
