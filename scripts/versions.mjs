// The list of tested versions of Web Awesome is package.json: every dev dependency "webawesome-<version>".
// Add one with: npm i -D --save-exact webawesome-3.17.0@npm:@awesome.me/webawesome@3.17.0
import { readFileSync } from 'node:fs'

const { devDependencies } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))

export const versions = Object.keys(devDependencies)
  .filter(name => name.startsWith('webawesome-'))
  .map(name => name.slice('webawesome-'.length))
  .sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))

/** The version in use: WA_VERSION, otherwise the newest. */
export const current = process.env.WA_VERSION ?? versions.at(-1)

if (!versions.includes(current)) throw new Error(`Web Awesome ${current} is not installed. Known: ${versions.join(', ')}`)
