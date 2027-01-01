import { accents, contrast, densities, expect, modes, open, resolve, shots, test, wholePage } from './helpers.js'

/** Web Awesome switches some transitions off itself, the theme shortens the rest to 1 ms. */
const still = async (...args) => expect(parseFloat(await style(...args))).toBeLessThanOrEqual(0.001)

const style = (locator, property, part) =>
  locator.evaluate((element, [property, part]) => getComputedStyle(part ? element.shadowRoot.querySelector(`[part~="${part}"]`) : element)[property], [property, part])

test('reduced motion: nothing moves, the dialog still opens and closes', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await page.waitForSelector('html[data-ready]')
  await still(page.locator('[data-shot=button] wa-button').first(), 'transitionDuration', 'button')
  await still(page.locator('[data-shot=switch] wa-switch').first(), 'transitionDuration', 'control')
  await page.locator('#open-dialog').click()
  await expect(page.locator('#dialog').getByText('Medium name')).toBeVisible()
  await still(page.locator('#dialog'), 'animationDuration', 'dialog')
  await page.locator('#dialog [data-close]').first().click()
  await expect(page.locator('#dialog').getByText('Medium name')).toBeHidden()
})

for (const mode of modes) {
  test(`more contrast, ${mode}`, async ({ page }) => {
    await page.emulateMedia({ contrast: 'more' })
    for (const accent of Object.values(accents)) {
      await open(page, { mode, accent })
      const [line, quiet, focus, button, surface, page_, raised] = await resolve(page, ['line', 'quiet', 'focus', 'button-line', 'surface', 'page', 'raised'].map(name => `var(--mollo-${name})`))
      for (const ground of [surface, page_, raised]) {
        expect(contrast(line, ground)).toBeGreaterThanOrEqual(3)
        expect(contrast(button, ground)).toBeGreaterThanOrEqual(3)
        expect(contrast(quiet, ground)).toBeGreaterThanOrEqual(7)
        expect(contrast(focus, ground)).toBeGreaterThanOrEqual(7)
      }
    }
    await open(page, { mode })
    await wholePage(page, `${shots}/preferences/more-contrast-${mode}.png`)
  })

  test(`contrast theme of the system, ${mode}`, async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active', colorScheme: mode })
    await open(page, { mode })
    const [highlight, canvas, face, text] = await resolve(page, ['Highlight', 'Canvas', 'ButtonFace', 'ButtonText'])
    const colour = async (...args) => (await resolve(page, [await style(...args)]))[0]

    // The chosen part of a group
    const radios = page.locator('[data-shot=radio-group] wa-radio-group').first().locator('wa-radio')
    expect(await colour(radios.nth(1), 'borderTopColor')).toEqual(highlight)
    expect(await colour(radios.nth(0), 'borderTopColor')).toEqual(face)
    expect(await style(page.locator('[data-shot=radio-group] wa-radio-group').first(), 'borderTopWidth', 'form-control-input')).toBe('1px')

    // The gentle selection
    const entries = page.locator('.list button')
    expect(await colour(entries.nth(2), 'borderInlineStartColor')).toEqual(highlight)
    expect(await colour(entries.nth(0), 'borderInlineStartColor')).toEqual(canvas)

    // Every button has an outline, the main one a stronger one
    const buttons = page.locator('[data-shot=button] wa-button')
    expect(await style(buttons.nth(0), 'borderTopWidth', 'button')).toBe('2px')
    expect(await style(buttons.nth(1), 'borderTopWidth', 'button')).toBe('1px')
    expect(contrast(await colour(buttons.nth(1), 'borderTopColor', 'button'), canvas)).toBeGreaterThan(3)
    expect(text).not.toEqual(canvas)

    // An error is a thicker line
    expect(await style(page.locator('[data-shot=input] wa-input').nth(3), 'borderTopWidth', 'input-wrapper')).toBe('3px')
    expect(await style(page.locator('[data-shot=input] wa-input').nth(0), 'borderTopWidth', 'input-wrapper')).toBe('1px')

    // Only the focused field has a ring
    for (const [name, part] of [['input', 'input-wrapper'], ['number-input', 'number-input'], ['textarea', 'textarea-wrapper']]) {
      const field = page.locator(`[data-shot=${name}] wa-${name}`).first()
      expect(await style(field, 'outlineStyle', part)).toBe('none')
      await field.evaluate(element => element.focus())
      expect(await style(field, 'outlineStyle', part)).toBe('solid')
      await field.evaluate(element => element.blur())
    }

    // The thumb shows in both positions
    const switches = page.locator('[data-shot=switch] wa-switch')
    for (const i of [0, 1]) expect(contrast(await colour(switches.nth(i), 'backgroundColor', 'thumb'), canvas)).toBeGreaterThan(3)

    expect(await style(page.locator('body'), 'backgroundColor')).toBe(mode === 'dark' ? 'rgb(0, 0, 0)' : 'rgb(255, 255, 255)') // the emulation is on
    await wholePage(page, `${shots}/preferences/forced-colors-${mode}.png`)
  })

  test(`without relative colours the page stays readable, ${mode}`, async ({ page }) => {
    await page.route('**/*.css', async route => {
      const response = await route.fetch()
      const css = await response.text()
      expect(css).toContain('(color: oklch(from red')
      await route.fulfill({ response, body: css.replaceAll('(color: oklch(from red', '(color: unknown(from red') })
    })
    await open(page, { mode })
    const pairs = [['on-accent', 'accent-fill'], ['accent-text', 'page'], ['accent-text', 'surface'], ['chosen-text', 'chosen-fill'], ['selected-text', 'selected-fill']]
    const colours = await resolve(page, pairs.flat().map(name => `var(--mollo-${name})`))
    pairs.forEach((pair, i) => expect(contrast(colours[2 * i], colours[2 * i + 1]), pair.join(' on ')).toBeGreaterThanOrEqual(4.5))
    await page.locator('[data-shot=in-use]').screenshot({ animations: 'disabled', path: `${shots}/preferences/no-relative-colours-${mode}.png` })
  })
}

test('the density changes measures, never colours or the font', async ({ page }) => {
  const read = async () => page.evaluate(() => {
    const names = ['page', 'surface', 'raised', 'text', 'quiet', 'line', 'strong', 'accent-text', 'accent-line', 'accent-fill', 'on-accent', 'chosen-fill', 'font-body']
    const computed = getComputedStyle(document.documentElement)
    return names.map(name => computed.getPropertyValue(`--mollo-${name}`))
  })
  const [normal, compact] = [[], []]
  for (const mode of modes) {
    for (const [i, density] of densities.entries()) {
      await open(page, { density, mode })
      ;[normal, compact][i].push(await read())
    }
  }
  expect(compact).toEqual(normal)
})
