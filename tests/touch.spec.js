import { densities, expect, modes, open, shots, test, testInNewBrowser } from './helpers.js'

/** Every control with the size in which it reacts, shadow roots included. */
const targets = page => page.evaluate(() => {
  const found = []
  const roots = [document]
  for (const root of roots) {
    for (const element of root.querySelectorAll('*')) {
      if (element.shadowRoot) roots.push(element.shadowRoot)
      if (!element.matches('button, wa-radio, [part~="input-wrapper"], [part~="number-input"], textarea, [part~="switch"]') || !element.checkVisibility()) continue
      const box = element.getBoundingClientRect()
      const after = getComputedStyle(element, '::after')
      const grown = after.position === 'absolute' && after.content !== 'none'
      found.push({
        name: `${root.host?.localName ?? ''} ${element.localName} ${element.getAttribute('part') ?? ''} «${(element.textContent || root.host?.label || '').trim()}»`,
        width: Math.max(box.width, grown ? parseFloat(after.width) : 0),
        height: Math.max(box.height, grown ? parseFloat(after.height) : 0)
      })
    }
  }
  return found
})

const fields = page => page.locator('wa-input, wa-number-input, wa-textarea').evaluateAll(elements => elements.map(element => {
  const input = element.shadowRoot.querySelector('input, textarea')
  return { name: element.label || element.textContent.trim(), size: parseFloat(getComputedStyle(input).fontSize), hidden: input.scrollWidth - input.clientWidth }
}))

for (const density of densities) {
  test(`targets, fields and width, ${density}`, async ({ page }, { project }) => {
    await open(page, { density })
    // On an iPad the rule for touch is at work, not the one for narrow pages
    expect(await page.evaluate(() => [matchMedia('(pointer: coarse)').matches, matchMedia('(width >= 44rem)').matches])).toEqual([true, project.name !== 'iphone'])

    // Cases the example does not show: the shortest texts, no text at all, a small field, a password
    await page.locator('[data-shot=input] .fields').evaluate(fields => fields.insertAdjacentHTML('beforeend', `
      <wa-button>I</wa-button><wa-switch aria-label="Alone"></wa-switch>
      <wa-input label="Small" size="s" value="a"></wa-input><wa-input label="Password" type="password" value="a" password-toggle></wa-input>
      <wa-radio-group label="Short" orientation="horizontal"><wa-radio value="s">S</wa-radio><wa-radio value="m">M</wa-radio></wa-radio-group>`))
    await expect(page.locator('wa-input[password-toggle] [part~="password-toggle-button"]')).toBeVisible()

    // Polled, because the dialog grows while it opens
    const check = async () => {
      expect((await targets(page)).length).toBeGreaterThan(60)
      await expect.poll(async () => (await targets(page)).filter(({ width, height }) => width < 43.9 || height < 43.9)).toEqual([])
    }
    await check()
    await page.locator('#open-dialog').tap()
    await expect(page.locator('#dialog').getByText('Medium name')).toBeVisible()
    await check()

    const all = await fields(page)
    expect(all.length).toBeGreaterThan(20)
    expect(all.filter(({ size }) => size < 16)).toEqual([])
    expect(all.filter(({ hidden }) => hidden > 1)).toEqual([]) // no value is cut off

    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
    // Controls stay inside their group
    expect(await page.locator('.setting > *').evaluateAll(elements => elements.filter(element => element.getBoundingClientRect().right > element.parentElement.getBoundingClientRect().right + 0.5).length)).toBe(0)

    // Only the type in fields grows
    const size = density === 'compact' ? ['13px', '12px'] : ['14px', '12px']
    const name = page.locator('[data-shot=input] wa-input').nth(1)
    expect(await name.evaluate(element => ['form-control-label', 'hint'].map(part => getComputedStyle(element.shadowRoot.querySelector(`[part~="${part}"]`)).fontSize))).toEqual(size)
    expect(await page.locator('[data-shot=button] wa-button').first().evaluate(element => getComputedStyle(element).fontSize)).toBe(size[0])
  })

  test(`the edge of a stepper reacts, ${density}`, async ({ page }) => {
    await open(page, { density })
    const number = page.locator('[data-shot=number-input] wa-number-input').first()
    await number.scrollIntoViewIfNeeded()
    const plus = await number.locator('[part~="stepper-increment"]').boundingBox()
    await page.touchscreen.tap(plus.x + plus.width / 2, plus.y - 1)
    await expect.poll(() => number.evaluate(element => String(element.value))).toBe('3')
  })

  test(`the edge of the clear button reacts, ${density}`, async ({ page }) => {
    await open(page, { density })
    const search = page.locator('[data-shot=input] wa-input[type=search]')
    await search.scrollIntoViewIfNeeded()
    const clear = await search.locator('[part~="clear-button"]').boundingBox()
    await page.touchscreen.tap(clear.x - 8, clear.y + clear.height / 2)
    await expect.poll(() => search.evaluate(element => element.value || '')).toBe('')
  })

  for (const mode of modes) {
    testInNewBrowser(`pictures, ${density}, ${mode}`, async ({ page }, { project }) => {
      await open(page, { density, mode })
      const name = `${shots}/${project.name.replace('-', '/')}-${density}-${mode}`
      await page.screenshot({ animations: 'disabled', fullPage: true, scale: 'css', path: `${name}.png` })
      await page.locator('#open-dialog').tap()
      await expect(page.locator('#dialog').getByText('Medium name')).toBeVisible()
      await page.waitForTimeout(100)
      await page.screenshot({ animations: 'disabled', scale: 'css', path: `${name}-dialog.png` })
    })
  }
}
