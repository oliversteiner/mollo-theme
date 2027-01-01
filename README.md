# Mollo Theme

Themes for [Web Awesome](https://webawesome.com): calm, compact, light and dark. Plain CSS, no JavaScript, no elements of its own. Every element is adjusted once, here, and looks the same in every app.

One base, two themes:

| Theme | For | Status |
|---|---|---|
| `app` | web and Windows editions of our Apple apps | 0.1.0 |
| `web` | web apps | planned |

It borrows density and proportions from Mac apps. It does not imitate macOS on other systems.

## Use

Web Awesome 3.14.0 or newer, Free or Pro. Install an exact version of the theme:

```bash
npm install --save-exact github:oliversteiner/mollo-theme#v0.1.0
```

```js
import '@awesome.me/webawesome/dist/styles/webawesome.css'
import 'mollo-theme/app.css'
```

```html
<html class="wa-theme-mollo-app wa-light">
```

| What | How |
|---|---|
| Dark | `wa-dark` instead of `wa-light`. The theme does not follow the system by itself. |
| Compact | add `mollo-compact`. Without it: Normal. |
| Accent colour | `:root { --mollo-accent: #1d4ed8; }` in the CSS of the app |

The theme takes the hue of the accent colour and sets the lightness itself. Tested are `#1D4ED8`, `#D7A068`, `#6280AA` and `#564A7E`: with them, all text measured on buttons, radio buttons and badges has a contrast of at least 4.5:1. Very saturated colours can fall below that on filled and plain brand buttons and on filled badges, for example `#FF0000`, `#00FF00` and `#00FFFF`. Measure another colour before you use it: add it to `accents` in `tests/helpers.js` and run `npm test`.

**Touch:** nothing to switch on. Where the finger is the main pointer (`pointer: coarse`, for example an iPad), and on pages narrower than 44rem, the elements of the theme react in an area of at least 44 × 44 px, in Normal and Compact. An input that shows both a clear button and a password toggle is the exception: these two stay narrower. With touch, the type in `wa-input`, `wa-number-input` and `wa-textarea` is at least 16 px, so Safari does not zoom into the page. Two things are up to the layout: a number input with a fixed width needs room for its larger buttons, for example `width: max(12.6em, 7.2rem + 2 * var(--mollo-target))`, and a row with a control needs a little padding, because the control is as high as the row.

## Rules for apps

- An app never restyles an element of Web Awesome. Is something missing? It goes into the theme.
- The CSS of an app only covers its layout, with the variables below.
- Apps pin an exact version.

## Variables for the layout

| Variable | Meaning |
|---|---|
| `--mollo-page`, `--mollo-surface`, `--mollo-raised` | grounds: page; panel; dialog, field, button |
| `--mollo-text`, `--mollo-quiet` | text, small text |
| `--mollo-line`, `--mollo-strong` | fine line; line that carries meaning (3:1) |
| `--mollo-hover` | ground of a row under the pointer |
| `--mollo-control-height`, `--mollo-row-height`, `--mollo-media-row-height` | heights of a control, a row, a row with a picture |
| `--mollo-target` | smallest size of a target: 24 px, for touch and on narrow pages 44 px |
| `--mollo-font-size`, `--mollo-font-size-small`, `--mollo-font-size-title` | type |
| `--mollo-space`, `--mollo-space-group` | distances |
| `--mollo-radius`, `--mollo-radius-panel` | corners |
| `--mollo-group-fill`, `--mollo-group-line-width`, `--mollo-group-padding` | groups of settings: cards in Normal, lines in Compact |
| `--mollo-segments-width` | on a `wa-radio-group` with buttons: `100%` fills the width |

**Gentle selection** in lists and navigation, tinted with a bar on the left. The bar is a border, so it stays in contrast themes:

```css
.entry { border-inline-start: var(--mollo-mark-width) solid var(--mollo-mark); }
.entry[aria-current] {
  color: var(--mollo-selected-text);
  background: var(--mollo-selected-fill);
  border-inline-start-color: var(--mollo-mark-selected);
}
```

**Codes and serial numbers:** the class `mollo-code` gives digits of one width, a slashed zero and distinct 1, l and I. It works on text and on fields. Number inputs always have digits of one width.

**Errors:** a field shows its error state after the person has used it (`:state(user-invalid)`) or when the app sets `custom-error`. Put the message into `hint`; colour alone is not enough.

**Label only for screen readers:** `<span slot="label" class="wa-visually-hidden">…</span>` leaves no gap above the field.

## Browsers

Everything works from Chrome and Edge 125 (WebView2 included), Safari 18 (also on iPad, iPadOS 18) and Firefox 128. Below that, Web Awesome itself has gaps, and the theme falls back to black and white instead of the accent colour: plain, but readable.

## Structure

| Path | Content |
|---|---|
| `app.css` | what an app imports: base and theme |
| `themes/app.css` | values only |
| `base/tokens.css` | accent, meanings, focus, preferences: from the values to the variables of Web Awesome |
| `base/elements/` | one file per element, for all themes |
| `fonts/` | Inter |
| `example/` | every element in every state |

A change to an element is made in one place and works in every theme. Does a theme need something different? The base gets a variable for it.

## Develop

```bash
npm ci
npx playwright install chromium webkit firefox
npm run dev             # example at http://localhost:5180
npm test                # newest version of Web Awesome: pictures, axe, contrast, preferences
npm run test:versions   # all versions in the list, and what differs between them
```

Pictures land in `screenshots/`. To test another version of Web Awesome, add one line to the dev dependencies:

```bash
npm i -D --save-exact webawesome-3.17.0@npm:@awesome.me/webawesome@3.17.0
```

`WA_VERSION=3.14.0 npm run dev` shows the example with another version.

## Contribute

Reports and pull requests are welcome, against the branch `dev`. Please keep to these points:

- `themes/` holds values only. Rules for an element go into its file in `base/elements/` and apply to every theme.
- Reach elements only through `::part()`, documented variables and documented states that exist since Web Awesome 3.14.0. Everything stays in `@layer wa-theme`.
- Only Web Awesome Free and Font Awesome Free: no files, themes, palettes or icons from the Pro editions.
- `npm run test:versions` passes. Look at the pictures in `screenshots/` too: no test reliably finds a missing icon.

## License

MIT. The font Inter: SIL Open Font License 1.1, see `fonts/LICENSE-Inter.txt`. The example uses icons of Font Awesome Free (CC BY 4.0); they are not part of the package.
