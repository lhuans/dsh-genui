import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { satisfies } from 'semver'
import { describe, expect, it } from 'vitest'

/**
 * The DSH runtime reads a plugin's dsh requirements from `engines.dsh` when
 * present and only falls back to the DSH peer packages when it is absent. It
 * evaluates those ranges with prereleases participating, so `0.3.0-rc.1` has to
 * satisfy them or the plugin manager refuses to install or enable the plugin
 * before any of its code runs.
 */
const DSH_PEERS = [
  '@deepseek-ai/dsh-client-ui-primitives',
  '@deepseek-ai/dsh-client-ui-slots',
  '@deepseek-ai/dsh-system-prompt',
] as const

/** Releases this package claims in its manifest. */
const SUPPORTED = ['0.2.2-rc.5', '0.2.3-alpha.4', '0.3.0-alpha.1', '0.3.0-rc.1', '0.3.0-rc.5', '0.4.0-alpha.1', '0.4.0'] as const

/** The next DSH line, which is not claimed. */
const REFUSED = ['0.4.1-0', '0.4.1-alpha.1', '0.4.1', '0.5.0-0', '0.5.0-alpha.1', '0.5.0'] as const

const manifest = JSON.parse(
  readFileSync(fileURLToPath(new URL('../package.json', import.meta.url)), 'utf8'),
) as {
  engines: Record<string, string>
  peerDependencies: Record<string, string>
}

/**
 * Evaluate a requirement the way the DSH plugin manager does.
 * @param range - semver range from the manifest.
 * @param version - running DSH version.
 * @returns whether that runtime satisfies the range.
 */
function accepts(range: string, version: string): boolean {
  return satisfies(version, range, { includePrerelease: true })
}

describe('declared DSH compatibility', () => {
  it('keeps engines.dsh and every DSH peer on one range', () => {
    const range = manifest.engines.dsh
    expect(range).toBeTypeOf('string')
    for (const peer of DSH_PEERS) {
      expect(manifest.peerDependencies[peer]).toBe(range)
    }
  })

  it.each(SUPPORTED)('accepts DSH %s', (version) => {
    expect(accepts(manifest.engines.dsh, version)).toBe(true)
    for (const peer of DSH_PEERS) expect(accepts(manifest.peerDependencies[peer], version)).toBe(true)
  })

  it.each(REFUSED)('refuses DSH %s', (version) => {
    expect(accepts(manifest.engines.dsh, version)).toBe(false)
  })

  it.each(['0.4.0-alpha.1', '0.4.0'])('accepts DSH %s in plain SemVer mode as well as prerelease mode', (version) => {
    // The 0.4 segment starts at its own prerelease so plain `satisfies` also sees alpha.1.
    expect(satisfies(version, manifest.engines.dsh)).toBe(true)
    expect(satisfies(version, manifest.engines.dsh, { includePrerelease: true })).toBe(true)
    for (const peer of DSH_PEERS) {
      expect(satisfies(version, manifest.peerDependencies[peer])).toBe(true)
      expect(satisfies(version, manifest.peerDependencies[peer], { includePrerelease: true })).toBe(true)
    }
  })
})
