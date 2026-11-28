import { CliError } from './errors.mjs'

export const PARTITION_FLAGS = [
  'path',
  'cleanup-token',
  'max-sessions',
  'max-bytes',
  'since',
  'repository',
  'digest',
  'checksum',
  'sessions',
  'entries',
  'records',
  'bytes',
]

type Flags = Record<string, string | boolean>
type OptionalString = (flags: Flags, key: string) => string | undefined

function nonNegativeInteger(raw: string | undefined, key: string): number | undefined {
  if (raw === undefined) return undefined
  const value = Number(raw)
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new CliError(`snapshot partition --${key} must be a non-negative integer.`)
  }
  return value
}

export function partitionFilters(
  flags: Flags,
  optionalString: OptionalString,
): { since?: string; repository?: string; digest?: true } {
  const since = optionalString(flags, 'since')
  const repository = optionalString(flags, 'repository')
  if (flags.digest !== undefined && flags.digest !== true)
    throw new CliError('snapshot partition --digest does not accept a value.')
  return {
    ...(since === undefined ? {} : { since }),
    ...(repository === undefined ? {} : { repository }),
    ...(flags.digest === true ? { digest: true as const } : {}),
  }
}

export function partitionCounts(
  flags: Flags,
  optionalString: OptionalString,
): { sessions: number; entries: number; records: number; bytes: number } | undefined {
  const sessions = nonNegativeInteger(optionalString(flags, 'sessions'), 'sessions')
  const entries = nonNegativeInteger(optionalString(flags, 'entries'), 'entries')
  const records = nonNegativeInteger(optionalString(flags, 'records'), 'records')
  const bytes = nonNegativeInteger(optionalString(flags, 'bytes'), 'bytes')
  if ([sessions, entries, records, bytes].every((value) => value === undefined)) return undefined
  if ([sessions, entries, records, bytes].some((value) => value === undefined)) {
    throw new CliError(
      'snapshot partition count verification requires --sessions, --entries, --records, and --bytes.',
    )
  }
  return { sessions: sessions!, entries: entries!, records: records!, bytes: bytes! }
}
