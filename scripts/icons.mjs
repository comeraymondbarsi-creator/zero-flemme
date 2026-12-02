// Génère les icônes de l'appli (PNG) à partir d'un dessin SVG : losange encre + « Z » blanc sur fond orange.
// Lancer : npm run icons
import sharp from 'sharp'
import { mkdirSync, writeFileSync } from 'node:fs'

const OR = '#ff4f1a'
const INK = '#16130f'

/** Le « Z » dans une boîte 100 × 100. */
const Z = '30,27 71,27 71,38 46,62 71,62 71,73 29,73 29,62 54,38 30,38'

/**
 * @param {number} k taille du losange (demi-diagonale, en % de l'icône)
 * @param {boolean} bg fond orange plein
 * @param {number} r arrondi du fond
 */
function svg(k, bg = true, r = 0) {
  const s = k / 50 // échelle du losange (boîte 100)
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="512" height="512">
  ${bg ? `<rect width="100" height="100" rx="${r}" fill="${OR}"/>` : ''}
  <g transform="translate(50 50) scale(${s}) translate(-50 -50)">
    <rect x="18" y="18" width="64" height="64" rx="9" fill="${INK}" transform="rotate(45 50 50)"/>
    <g transform="translate(50 50) scale(.78) translate(-50 -50)"><polygon points="${Z}" fill="#fff"/></g>
  </g>
</svg>`
}

const badge = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><polygon points="${Z}" fill="#fff" transform="translate(50 50) scale(1.15) translate(-50 -50)"/></svg>`

const out = 'public/icons'
mkdirSync(out, { recursive: true })

const jobs = [
  ['icon-192.png', svg(44), 192],
  ['icon-512.png', svg(44), 512],
  ['maskable-192.png', svg(36), 192],
  ['maskable-512.png', svg(36), 512],
  ['apple-touch-icon.png', svg(40), 180],
  ['favicon-32.png', svg(48, true, 18), 32],
  ['badge-96.png', badge, 96],
]
for (const [name, s, size] of jobs) {
  await sharp(Buffer.from(s)).resize(size, size).png().toFile(`${out}/${name}`)
  console.log('ok', name)
}
writeFileSync('public/favicon.svg', svg(48, true, 18))
console.log('ok favicon.svg')
