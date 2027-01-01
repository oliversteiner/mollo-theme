// npm run test:versions: tests every version of Web Awesome in the list (scripts/versions.mjs) at the same time,
// then compares the pictures of each version with those of the oldest one. A difference is reported and fails the run
// unless it is accepted below, with its reason.
import { spawn } from 'node:child_process'
import { appendFileSync, globSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import pixelmatch from 'pixelmatch'
import { PNG } from 'pngjs'
import { versions } from './versions.mjs'

/** Known differences: name of the picture without folder → reason. */
const accepted = {}

/**
 * What counts as different: one pixel that clearly differs, or many that differ a little, like a shadow moved by 1px.
 * A few pixels at rounded corners differ a little from run to run, also within one version.
 */
const limits = [{ threshold: 0.1, pixels: 0 }, { threshold: 0.02, pixels: 50 }]

process.chdir(new URL('..', import.meta.url).pathname)

const test = version => new Promise(done => {
  let output = ''
  const child = spawn('node', ['scripts/test.mjs'], { env: { ...process.env, WA_VERSION: version } })
  child.stdout.on('data', data => { output += data })
  child.stderr.on('data', data => { output += data })
  child.on('close', status => {
    console.log(output)
    done({ version, passed: status === 0 })
  })
})
const results = await Promise.all(versions.map(test))

const [oldest, ...others] = versions
const lines = [`# Web Awesome ${versions.join(', ')}`, '', ...results.map(({ version, passed }) => `* ${version}: tests ${passed ? 'passed' : '**failed**'}`)]
let failed = results.some(({ passed }) => !passed)

for (const version of others) {
  const differences = []
  const pictures = globSync('**/*.png', { cwd: `screenshots/${oldest}` }).sort()
  if (!pictures.length) failed = true
  for (const picture of pictures) {
    let a, b
    try {
      [a, b] = [oldest, version].map(name => PNG.sync.read(readFileSync(`screenshots/${name}/${picture}`)))
    } catch (error) {
      differences.push([picture, error.message])
      continue
    }
    if (a.width !== b.width || a.height !== b.height) {
      differences.push([picture, `size ${a.width} × ${a.height} → ${b.width} × ${b.height}`])
      continue
    }
    const difference = new PNG({ width: a.width, height: a.height })
    let pixels
    const exceeded = limits.find(({ threshold, pixels: allowed }) => {
      pixels = pixelmatch(a.data, b.data, difference.data, a.width, a.height, { threshold })
      return pixels > allowed
    })
    if (!exceeded) continue
    const file = `screenshots/difference-${oldest}-${version}/${picture}`
    mkdirSync(dirname(file), { recursive: true })
    writeFileSync(file, PNG.sync.write(difference))
    differences.push([picture, `${pixels} pixels (threshold ${exceeded.threshold}), see ${file}`])
  }
  lines.push('', `## ${oldest} → ${version}`, '', `${pictures.length} pictures compared, ${differences.length} different.`, '')
  for (const [picture, what] of differences) {
    const reason = accepted[picture.split('/').pop().replace('.png', '')]
    if (!reason) failed = true
    lines.push(`* ${picture}: ${what}${reason ? ` (accepted: ${reason})` : ''}`)
  }
}

const report = `${lines.join('\n')}\n`
writeFileSync('screenshots/versions.md', report)
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, report)
console.log(report)
process.exit(failed ? 1 : 0)
