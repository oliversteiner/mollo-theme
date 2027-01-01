// Font Awesome Free, bundled: the default of Web Awesome loads its icons from another server.
import { registerIconLibrary } from '@awesome.me/webawesome/dist/components/icon/library.js'
import {
  faBarcode, faBox, faCircleCheck, faCircleExclamation, faCircleInfo, faFont, faHouse, faImage,
  faMagnifyingGlass, faPlus, faPrint, faQrcode, faTableCells, faTrash, faTriangleExclamation
} from '@fortawesome/free-solid-svg-icons'

const icons = Object.fromEntries(
  [
    faBarcode, faBox, faCircleCheck, faCircleExclamation, faCircleInfo, faFont, faHouse, faImage,
    faMagnifyingGlass, faPlus, faPrint, faQrcode, faTableCells, faTrash, faTriangleExclamation
  ].map(({ iconName, icon: [width, height, , , path] }) => [
    iconName,
    `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}"><path fill="currentColor" d="${path}"/></svg>`)}`
  ])
)

registerIconLibrary('default', { resolver: name => icons[name] ?? '' })
