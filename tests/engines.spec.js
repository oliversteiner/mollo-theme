import { densities, expect, open, resolve, test } from './helpers.js'

test('the theme works in this browser', async ({ page }) => {
  await open(page)
  const [fill, on, raised, chosen] = await resolve(page, ['var(--mollo-accent-fill)', 'var(--mollo-on-accent)', 'var(--mollo-raised)', 'var(--mollo-chosen-fill)'])
  expect(fill[2]).toBeGreaterThan(fill[0] + 80) // derived from the blue accent, not the fallback
  expect(on).toEqual([255, 255, 255])
  expect(chosen).not.toEqual(raised)

  const look = await page.evaluate(() => {
    const part = (selector, name) => getComputedStyle(document.querySelector(selector).shadowRoot.querySelector(`[part~="${name}"]`))
    const chosen = getComputedStyle(document.querySelectorAll('[data-shot=radio-group] wa-radio')[1])
    return {
      gradient: part('[data-shot=button] wa-button', 'button').backgroundImage.startsWith('linear-gradient'),
      height: part('[data-shot=button] wa-button', 'button').height,
      raisedGroup: part('[data-shot=radio-group] wa-radio-group', 'form-control-input').boxShadow !== 'none',
      pressedIn: chosen.boxShadow.includes('inset') && chosen.fontWeight === '600',
      error: part('[data-shot=input] wa-input[custom-error]', 'input-wrapper').boxShadow.includes('inset'),
      code: part('[data-shot=input] .mollo-code', 'input').fontFeatureSettings.includes('ss02'),
      font: document.fonts.check('14px "Inter Variable"')
    }
  })
  expect(look).toEqual({ gradient: true, height: '36px', raisedGroup: true, pressedIn: true, error: true, code: true, font: true })
})

test('an error shows after the person has used the field', async ({ page }) => {
  await open(page)
  await page.evaluate(() => {
    const field = Object.assign(document.createElement('wa-input'), { id: 'new', label: 'New', required: true })
    document.querySelector('[data-shot=input] .fields').append(field)
  })
  const field = page.locator('#new')
  const shadow = () => field.evaluate(element => getComputedStyle(element.shadowRoot.querySelector('[part~="input-wrapper"]')).boxShadow)
  await field.getByRole('textbox').click()
  expect(await shadow()).toBe('none')
  await field.getByRole('textbox').fill('a')
  await field.getByRole('textbox').fill('')
  await field.getByRole('textbox').blur()
  await expect.poll(shadow).toContain('inset')
})

for (const density of densities) {
  test(`stacked parts fill the width of their group, ${density}`, async ({ page }) => {
    await open(page, { density })
    const group = page.locator('wa-radio-group[label=Stacked]')
    for (const radio of await group.locator('wa-radio').all()) {
      await radio.click() // the chosen part is bolder and wider
      await expect(radio).toHaveAttribute('aria-checked', 'true')
      const gaps = await group.evaluate(element => {
        const { left, right } = element.shadowRoot.querySelector('[part~="form-control-input"]').getBoundingClientRect()
        return [...element.children].flatMap(part => {
          const box = part.getBoundingClientRect()
          return [box.left - left, right - box.right].map(Math.abs)
        })
      })
      expect(gaps).toHaveLength(6)
      expect(Math.max(...gaps)).toBeLessThan(0.1)
    }
  })
}

test('a disabled button does not react to the pointer', async ({ page }) => {
  await open(page)
  await page.locator('[data-shot=button] .row').first().evaluate(row => {
    const looks = ['accent', 'filled', 'filled-outlined', 'outlined', 'plain']
    const variants = ['neutral', 'brand', 'success', 'warning', 'danger']
    row.innerHTML = looks.flatMap(look => variants.map(variant => `<wa-button appearance="${look}" variant="${variant}" disabled>${look} ${variant}</wa-button>`)).join('') + '<wa-button>Enabled</wa-button>'
  })
  await page.addStyleTag({ content: 'wa-button::part(button) { transition: none !important; }' })
  const buttons = page.locator('[data-shot=button] .row >> nth=0 >> wa-button')
  await expect(buttons.last().locator('[part~="button"]')).toBeVisible()
  await page.setViewportSize({ width: 1280, height: 1600 }) // every button has to be in view, the pointer does not scroll
  await page.mouse.move(0, 0)
  const look = element => {
    const { backgroundColor, backgroundImage, borderColor, boxShadow, color, transform } = getComputedStyle(element.shadowRoot.querySelector('[part~="button"]'))
    return [backgroundColor, backgroundImage, borderColor, boxShadow, color, transform].join()
  }
  const reacting = []
  for (const button of await buttons.elementHandles()) {
    const { x, y, width, height } = await button.boundingBox()
    const rest = await button.evaluate(look)
    await page.mouse.move(x + width / 2, y + height / 2)
    if ((await button.evaluate(look)) !== rest) reacting.push(`${await button.textContent()}, hover`)
    await page.mouse.down()
    if ((await button.evaluate(look)) !== rest) reacting.push(`${await button.textContent()}, pressed`)
    await page.mouse.up()
  }
  // The enabled button proves that the pointer arrives
  expect(reacting).toEqual(['Enabled, hover', 'Enabled, pressed'])
})

test('the complete font loads only when a page needs it', async ({ page }) => {
  const fonts = []
  page.on('request', request => { if (request.url().includes('.woff2')) fonts.push(request.url().split('/').pop().replace(/-[\w-]{8}\.woff2$/, '')) })
  await open(page)
  expect([...new Set(fonts)]).toEqual(['inter-latin'])
  await page.evaluate(() => { document.querySelector('h1').textContent = 'Žluťoučký' })
  await expect.poll(() => fonts).toContain('inter')
})
