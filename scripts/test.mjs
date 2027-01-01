// npm test: builds the example with one version of Web Awesome (WA_VERSION, otherwise the newest) and tests it.
import { spawnSync } from 'node:child_process'
import { rmSync } from 'node:fs'
import { current } from './versions.mjs'

const run = (...args) => {
  const { status } = spawnSync('npx', args, { stdio: 'inherit', env: { ...process.env, WA_VERSION: current } })
  if (status !== 0) process.exit(status ?? 1)
}

console.log(`\nWeb Awesome ${current}`)
rmSync(new URL(`../screenshots/${current}`, import.meta.url), { recursive: true, force: true })
run('vite', 'build', '--logLevel', 'warn')
run('playwright', 'test', ...process.argv.slice(2))
