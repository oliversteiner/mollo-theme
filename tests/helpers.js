import { expect, test as base } from '@playwright/test'
import { PNG } from 'pngjs'
import { current } from '../scripts/versions.mjs'

export { expect }
export const shots = `screenshots/${current}`
export const accents = { blue: '1D4ED8', orange: 'D7A068', steel: '6280AA', violet: '564A7E' }
export const densities = ['normal', 'compact']
export const modes = ['light', 'dark']

/** Every test fails on a request to another server and on an error in the page. */
export const test = base.extend({
  page: async ({ page }, use) => {
    const problems = []
    page.on('request', request => {
      if (!/^(http:\/\/localhost|data:|blob:)/.test(request.url())) problems.push(`Request to ${request.url()}`)
    })
    page.on('pageerror', error => problems.push(error.message))
    await use(page)
    expect(problems).toEqual([])
  }
})

/**
 * For pictures in WebKit: every test gets a browser of its own. A browser that has taken pictures before draws the
 * corners of some shadows slightly differently, and which tests share a browser changes from run to run.
 */
export const testInNewBrowser = test.extend({
  context: async ({ browser }, use, { project }) => {
    const own = await browser.browserType().launch()
    await use(await own.newContext(project.use))
    await own.close()
  }
})

export async function open(page, { density = 'normal', mode = 'light', accent = accents.blue } = {}) {
  await page.goto(`/?${new URLSearchParams({ density, mode, accent })}`)
  await page.waitForSelector('html[data-ready]')
  // Icons and transitions have to settle, or pictures differ from run to run
  await page.addStyleTag({ content: '* { caret-color: transparent !important; } #version { visibility: hidden; } html { --wa-transition-normal: 1ms !important; --wa-transition-fast: 1ms !important; }' })
  await page.waitForFunction(() => [...document.querySelectorAll('wa-icon[name]')].every(icon => icon.shadowRoot?.querySelector('svg path')))
}

/** A picture of the whole page. Not with fullPage: that ends the emulation of a contrast theme. */
export async function wholePage(page, path) {
  const height = await page.evaluate(() => document.documentElement.scrollHeight)
  await page.setViewportSize({ width: 1280, height })
  await page.screenshot({ animations: 'disabled', path })
}

/** Colours (any CSS value) as [r, g, b], resolved where the element is. */
export const resolve = (page, values, selector = 'html') =>
  page.locator(selector).first().evaluate((element, values) => {
    const probe = element.appendChild(document.createElement('i'))
    probe.style.forcedColorAdjust = 'none'
    const context = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true })
    const result = values.map(value => {
      probe.style.backgroundColor = ''
      probe.style.backgroundColor = value
      context.clearRect(0, 0, 1, 1)
      context.fillStyle = getComputedStyle(probe).backgroundColor
      context.fillRect(0, 0, 1, 1)
      return [...context.getImageData(0, 0, 1, 1).data].slice(0, 3)
    })
    probe.remove()
    return result
  }, values)

const luminance = rgb => {
  const [r, g, b] = rgb.map(value => (value /= 255) <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export const contrast = (a, b) => {
  const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y)
  return (high + 0.05) / (low + 0.05)
}

/** The lowest contrast between a colour and any pixel in a picture. */
export function worst(buffer, colour) {
  const { data } = PNG.sync.read(buffer)
  const seen = new Set()
  let lowest = Infinity
  for (let i = 0; i < data.length; i += 4) {
    const key = (data[i] << 16) | (data[i + 1] << 8) | data[i + 2]
    if (seen.has(key)) continue
    seen.add(key)
    lowest = Math.min(lowest, contrast(colour, [data[i], data[i + 1], data[i + 2]]))
  }
  return lowest
}
