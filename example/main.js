import '@awesome.me/webawesome/dist/styles/webawesome.css'
import '../app.css'
import './example.css'

import './icons.js'
import '@awesome.me/webawesome/dist/components/badge/badge.js'
import '@awesome.me/webawesome/dist/components/button/button.js'
import '@awesome.me/webawesome/dist/components/callout/callout.js'
import '@awesome.me/webawesome/dist/components/dialog/dialog.js'
import '@awesome.me/webawesome/dist/components/icon/icon.js'
import '@awesome.me/webawesome/dist/components/input/input.js'
import '@awesome.me/webawesome/dist/components/number-input/number-input.js'
import '@awesome.me/webawesome/dist/components/radio-group/radio-group.js'
import '@awesome.me/webawesome/dist/components/radio/radio.js'
import '@awesome.me/webawesome/dist/components/switch/switch.js'
import '@awesome.me/webawesome/dist/components/textarea/textarea.js'

const root = document.documentElement
const $ = selector => document.querySelector(selector)

// The page keeps its settings in the address, so a view can be shared and tested.
const params = new URLSearchParams(location.search)
const settings = {
  density: params.get('density') ?? 'normal',
  mode: params.get('mode') ?? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'),
  accent: params.get('accent') ?? '1D4ED8'
}

function apply() {
  root.classList.toggle('mollo-compact', settings.density === 'compact')
  root.classList.toggle('wa-dark', settings.mode === 'dark')
  root.classList.toggle('wa-light', settings.mode !== 'dark')
  root.style.setProperty('--mollo-accent', `#${settings.accent}`)
  history.replaceState(null, '', `?${new URLSearchParams(settings)}${location.hash}`)
}

for (const name of Object.keys(settings)) {
  const group = $(`#${name}`)
  group.value = settings[name]
  group.addEventListener('change', () => {
    settings[name] = group.value
    apply()
  })
}
apply()

$('#version').textContent = `Web Awesome ${__WA_VERSION__}`
$('#open-dialog').addEventListener('click', () => { $('#dialog').open = true })
$('#dialog').addEventListener('click', event => {
  if (event.target.closest('[data-close]')) $('#dialog').open = false
})

for (const list of document.querySelectorAll('.list')) {
  list.addEventListener('click', event => {
    const item = event.target.closest('button')
    if (!item) return
    for (const other of list.querySelectorAll('button')) other.setAttribute('aria-pressed', String(other === item))
  })
}

await Promise.all(['wa-button', 'wa-input', 'wa-radio-group', 'wa-switch', 'wa-dialog'].map(name => customElements.whenDefined(name)))
await document.fonts.ready
root.dataset.ready = ''
