// Points every plugin manifest and pinned `agent-blackboard@x.y.z` reference at the package version.
// `--check` changes nothing and fails when any of them differs (run by `pnpm lint`).
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'

const version = JSON.parse(readFileSync('packages/agent-blackboard/package.json', 'utf8')).version
const check = process.argv.includes('--check')
const pluginPaths = [
  '.claude-plugin/plugin.json',
  'plugins/agent-blackboard/.codex-plugin/plugin.json',
]
const packageReferencePaths = [
  'README.md',
  'docs/agent-hosts.md',
  'plugins/agent-blackboard/.claude-mcp.json',
  'plugins/agent-blackboard/.mcp.json',
  'plugins/agent-blackboard/skills/agent-blackboard/SKILL.md',
  'plugins/agent-blackboard/skills/distill/SKILL.md',
]
const packageReference = /agent-blackboard@v?\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?/g
const stale = []

for (const pluginPath of pluginPaths) {
  const plugin = JSON.parse(readFileSync(pluginPath, 'utf8'))
  if (plugin.version === version) continue
  stale.push(`${pluginPath}: version ${plugin.version}`)
  plugin.version = version
  if (!check) writeFileSync(pluginPath, `${JSON.stringify(plugin, null, 2)}\n`)
}

for (const packageReferencePath of packageReferencePaths) {
  const source = readFileSync(packageReferencePath, 'utf8')
  const references = source.match(packageReference) ?? []
  if (references.length === 0) {
    throw new Error(`No pinned agent-blackboard package reference in ${packageReferencePath}`)
  }
  const old = [
    ...new Set(references.filter((reference) => reference !== `agent-blackboard@${version}`)),
  ]
  if (old.length === 0) continue
  stale.push(`${packageReferencePath}: ${old.join(', ')}`)
  if (!check)
    writeFileSync(
      packageReferencePath,
      source.replaceAll(packageReference, `agent-blackboard@${version}`),
    )
}

if (check) {
  if (stale.length > 0) {
    console.error(
      `Not pinned to agent-blackboard@${version} (run node .github/scripts/sync-plugin-version.mjs):`,
    )
    for (const line of stale) console.error(`  ${line}`)
    process.exit(1)
  }
} else {
  const pnpm = process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm'
  execFileSync(pnpm, ['exec', 'oxfmt', ...pluginPaths, ...packageReferencePaths], {
    stdio: 'inherit',
  })
}
