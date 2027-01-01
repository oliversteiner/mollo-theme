import { densities, expect, modes, open, shots, test } from './helpers.js'

for (const density of densities) {
  for (const mode of modes) {
    const folder = `${shots}/${density}-${mode}`

    test(`pictures of every element, ${density}, ${mode}`, async ({ page }) => {
      await open(page, { density, mode })
      const sections = page.locator('[data-shot]')
      expect(await sections.count()).toBeGreaterThan(8)
      for (const section of await sections.all()) {
        await section.screenshot({ animations: 'disabled', path: `${folder}/${await section.getAttribute('data-shot')}.png` })
      }

      await page.locator('#open-dialog').click()
      await expect(page.locator('#dialog').getByText('Medium name')).toBeVisible()
      await page.waitForTimeout(100)
      await page.screenshot({ animations: 'disabled', path: `${folder}/dialog.png` })
    })

    // Real states, not imitated ones: pointer over, keyboard focus, pointer pressed
    test(`pictures of the states, ${density}, ${mode}`, async ({ page }) => {
      await open(page, { density, mode })
      const targets = {
        'Main button': '[data-shot=button] wa-button >> nth=0',
        'Button': '[data-shot=button] wa-button >> nth=1',
        'Button, danger': '[data-shot=button] wa-button >> nth=2',
        'Button, plain': '[data-shot=button] wa-button >> nth=5',
        'Button, outlined brand': '[data-shot=button] wa-button >> nth=6',
        'Radio button': '[data-shot=radio-group] wa-radio >> nth=0',
        'Radio button, chosen': '[data-shot=radio-group] wa-radio >> nth=1',
        'Radio': '[data-shot=radio-group] wa-radio-group:nth-of-type(5) wa-radio >> nth=0',
        'Switch': '[data-shot=switch] wa-switch >> nth=1',
        'Input': '[data-shot=input] wa-input >> nth=0',
        'Input, error': '[data-shot=input] wa-input >> nth=3',
        'Number input': '[data-shot=number-input] wa-number-input >> nth=1',
        'Textarea': '[data-shot=textarea] wa-textarea >> nth=0',
        'List entry': '.list button >> nth=0',
        'List entry, chosen': '.list button >> nth=2'
      }
      // No scrolling, so every element stays on the same whole pixels
      await page.setViewportSize({ width: 1280, height: await page.evaluate(() => document.documentElement.scrollHeight) })
      const rows = []
      for (const [name, selector] of Object.entries(targets)) {
        const target = page.locator(selector)
        const clip = await target.boundingBox()
        const box = { x: Math.floor(clip.x) - 6, y: Math.floor(clip.y) - 6, width: Math.ceil(clip.width) + 12, height: Math.ceil(clip.height) + 12 }
        const cell = async () => `<td><img src="data:image/png;base64,${(await page.screenshot({ animations: 'disabled', clip: box })).toString('base64')}"></td>`
        const cells = []

        await page.mouse.move(0, 0)
        cells.push(await cell())
        await target.hover()
        cells.push(await cell())
        await page.mouse.move(0, 0)
        await page.keyboard.press('Shift') // the next focus counts as one of the keyboard
        await target.evaluate(element => element.focus({ focusVisible: true }))
        cells.push(await cell())
        await page.evaluate(() => document.activeElement.blur())
        // Press, take the picture, then leave before releasing: nothing gets chosen
        await target.hover()
        await page.mouse.down()
        cells.push(await cell())
        await page.mouse.move(0, 0)
        await page.mouse.up()
        await page.evaluate(() => document.activeElement?.blur())
        rows.push(`<tr><th>${name}</th>${cells.join('')}</tr>`)
      }
      const [background, colour] = mode === 'dark' ? ['#17191c', '#e6e9ed'] : ['#fff', '#16191d']
      const sheet = await page.context().newPage()
      await sheet.setContent(`<style>body{margin:0;background:${background};color:${colour};font:13px system-ui}th{text-align:start;white-space:nowrap;font-weight:500;padding:4px 16px 4px 8px}thead th{padding-top:12px}</style>
        <table><thead><tr><th></th><th>Normal</th><th>Pointer over</th><th>Focus</th><th>Pressed</th></tr></thead>${rows.join('')}</table>`)
      await sheet.locator('table').screenshot({ animations: 'disabled', path: `${folder}/states.png` })
    })
  }
}
