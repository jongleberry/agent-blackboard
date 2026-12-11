import { readFileSync } from 'node:fs'

// `../package.json` resolves to the package root from both `src/` (tests) and
// `dist/` (the published build), so the version always matches the installed package.
const packageJson = JSON.parse(
  readFileSync(new URL('../package.json', import.meta.url), 'utf8'),
) as {
  version: string
}

export const VERSION = packageJson.version
