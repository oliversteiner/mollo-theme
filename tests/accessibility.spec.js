import AxeBuilder from '@axe-core/playwright'
import { accents, densities, expect, modes, open, test } from './helpers.js'

const check = async page => {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze()
  expect(violations.map(({ id, nodes }) => `${id}: ${nodes.map(node => node.target.flat().join(' ')).join(' | ')}`)).toEqual([])
}

for (const density of densities) {
  for (const mode of modes) {
    // The accent changes colours only and the density measures only, so not every pair is needed
    for (const [name, accent] of Object.entries(density === 'normal' ? accents : { blue: accents.blue })) {
      test(`axe, ${density}, ${mode}, ${name}`, async ({ page }) => {
        await open(page, { density, mode, accent })
        await check(page)
      })
    }

    test(`axe, dialog, ${density}, ${mode}`, async ({ page }) => {
      await open(page, { density, mode })
      await page.locator('#open-dialog').click()
      await expect(page.locator('#dialog').getByText('Medium name')).toBeVisible()
      await page.waitForTimeout(100)
      await check(page)
    })

    test(`narrow page: targets of 44 px, nothing sticks out, ${density}, ${mode}`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 })
      await open(page, { density, mode })
      await check(page)
      const small = await page.evaluate(() => {
        const height = element => element.getBoundingClientRect().height
        const part = (element, name) => element.shadowRoot.querySelector(`[part~="${name}"]`)
        const targets = [
          ...[...document.querySelectorAll('main wa-button')].map(e => [e, part(e, 'button')]),
          ...[...document.querySelectorAll('wa-radio')].map(e => [e, e]),
          ...[...document.querySelectorAll('wa-switch')].map(e => [e, part(e, 'switch')]),
          ...[...document.querySelectorAll('wa-input')].map(e => [e, part(e, 'input-wrapper')]),
          ...[...document.querySelectorAll('wa-number-input')].map(e => [e, part(e, 'number-input')]),
          ...[...document.querySelectorAll('.list button')].map(e => [e, e])
        ]
        return targets.filter(([e, target]) => !e.closest('wa-dialog') && height(target) < 43.9).map(([e, target]) => `${e.localName} «${(e.label || e.textContent).trim()}» ${height(target)}`)
      })
      expect(small).toEqual([])
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
    })
  }
}

test('measures of the two densities', async ({ page }) => {
  const measure = () => page.evaluate(() => {
    const height = (selector, part) => document.querySelector(selector).shadowRoot.querySelector(`[part~="${part}"]`).getBoundingClientRect().height
    return {
      text: getComputedStyle(document.body).fontSize,
      button: height('[data-shot=button] wa-button', 'button'),
      input: height('[data-shot=input] wa-input', 'input-wrapper'),
      number: height('[data-shot=number-input] wa-number-input', 'number-input'),
      radio: document.querySelector('[data-shot=radio-group] wa-radio').getBoundingClientRect().height,
      row: document.querySelector('.list button').getBoundingClientRect().height
    }
  })
  await open(page)
  expect(await measure()).toEqual({ text: '14px', button: 36, input: 36, number: 36, radio: 36, row: 44 })
  await open(page, { density: 'compact' })
  expect(await measure()).toEqual({ text: '13px', button: 28, input: 28, number: 28, radio: 28, row: 36 })
})
