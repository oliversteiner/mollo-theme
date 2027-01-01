import { accents, contrast, expect, modes, open, resolve, test, worst } from './helpers.js'

// axe cannot judge text on a gradient, so these are measured pixel by pixel: the text is made invisible,
// the lowest contrast between its colour and any pixel below it counts.
const pointer = {
  normal: page => page.mouse.move(0, 0),
  hover: (page, target) => target.hover(),
  pressed: async (page, target) => { await target.hover(); await page.mouse.down() }
}

for (const mode of modes) {
  for (const [name, accent] of Object.entries(accents)) {
    test(`text on buttons, radio buttons and badges, ${mode}, ${name}`, async ({ page }, info) => {
      await open(page, { mode, accent })
      await page.addStyleTag({ content: '* { -webkit-text-fill-color: transparent !important; } wa-icon { visibility: hidden; }' })
      const results = []
      const measure = async (target, states) => {
        await target.scrollIntoViewIfNeeded()
        for (const state of states) {
          await pointer[state](page, target)
          await page.waitForTimeout(20)
          const { box, colour, label } = await target.evaluate(element => {
            const text = element.shadowRoot.querySelector('[part~="label"]') ?? element
            const { x, y, width, height } = text.getBoundingClientRect()
            return { box: { x, y, width, height }, colour: getComputedStyle(text).color, label: `${element.localName} ${element.getAttribute('variant') ?? ''} ${element.getAttribute('appearance')} «${element.textContent.trim()}»` }
          })
          const [rgb] = await resolve(page, [colour])
          // A little less on each side: the corners of a badge show the page behind it
          const inset = { x: box.x + 6, y: box.y + 2, width: box.width - 12, height: box.height - 4 }
          results.push([Math.round(worst(await page.screenshot({ clip: inset }), rgb) * 100) / 100, `${label}, ${state}`])
          if (state === 'pressed') { await page.mouse.move(0, 0); await page.mouse.up() }
        }
      }
      // Only the main colour follows the accent; everything else is measured once per mode
      const part = name === 'blue' ? '' : '[variant=brand]'
      for (const button of await page.locator(`[data-shot=button] wa-button${part}:not([disabled], [loading], :has(wa-icon:only-child))`).all()) await measure(button, ['normal', 'hover', 'pressed'])
      for (const radio of await page.locator('[data-shot=radio-group] wa-radio-group:nth-of-type(1) wa-radio').all()) await measure(radio, ['normal', 'hover'])
      for (const badge of await page.locator('[data-shot=badge] wa-badge').all()) await measure(badge, ['normal'])

      results.sort(([a], [b]) => a - b)
      info.annotations.push({ type: 'lowest', description: `${results[0][0]} ${results[0][1]}` })
      console.log(`${mode}, ${name}: text at least ${results[0][0]} (${results[0][1]})`)
      expect(results.filter(([value]) => value < 4.5)).toEqual([])
    })

    test(`lines, controls and focus, ${mode}, ${name}`, async ({ page }) => {
      await open(page, { mode, accent })
      const pairs = [
        // colour, ground, required
        ['--mollo-strong', '--mollo-raised', 3], // border of a field, inside
        ['--mollo-strong', '--mollo-surface', 3],
        ['--mollo-strong', '--mollo-page', 3],
        ['--wa-form-control-activated-color', '--mollo-surface', 3], // switch and radio
        ['--wa-form-control-activated-color', '--mollo-page', 3],
        ['--mollo-focus', '--mollo-page', 3],
        ['--mollo-focus', '--mollo-surface', 3],
        ['--mollo-focus', '--mollo-raised', 3],
        ['--mollo-chosen-text', '--mollo-chosen-fill', 4.5], // text and focus ring of the chosen part
        ['--mollo-mark-selected', '--mollo-selected-fill', 3],
        ['--mollo-mark-selected', '--mollo-page', 3],
        ['--mollo-selected-text', '--mollo-selected-fill', 4.5],
        ['--mollo-quiet', '--mollo-page', 4.5],
        ['--mollo-quiet', '--mollo-surface', 4.5],
        ['--mollo-quiet', '--mollo-hover', 4.5],
        ['--mollo-accent-text', '--mollo-page', 4.5],
        ['--mollo-accent-text', '--mollo-surface', 4.5],
        ['--mollo-danger', '--mollo-page', 4.5],
        ['--mollo-danger', '--mollo-raised', 4.5]
      ]
      const colours = await resolve(page, pairs.flatMap(([a, b]) => [`var(${a})`, `var(${b})`]))
      const results = pairs.map(([a, b, required], i) => ({ pair: `${a} on ${b}`, required, value: Math.round(contrast(colours[2 * i], colours[2 * i + 1]) * 100) / 100 }))
      const lowest = results.reduce((x, y) => (x.value / x.required < y.value / y.required ? x : y))
      console.log(`${mode}, ${name}: tightest pair ${lowest.value} (${lowest.pair}, needs ${lowest.required})`)
      expect(results.filter(({ value, required }) => value < required)).toEqual([])
    })
  }
}
