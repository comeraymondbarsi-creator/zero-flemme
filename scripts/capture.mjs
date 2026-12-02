// Captures Playwright en taille téléphone (390 × 844) de chaque animation.
// 1. Lance l'appli : npm run dev
// 2. Dans un autre terminal : npm run capture
// Résultat : captures/anims/<id>.png (une image par exo) + captures/planches/*.png (6 exos par planche).
import { mkdirSync, rmSync } from 'node:fs'
import { chromium } from 'playwright'
import sharp from 'sharp'

const base = process.argv[2] ?? 'http://localhost:5173/'
const out = 'captures/anims'
rmSync('captures', { recursive: true, force: true })
mkdirSync(out, { recursive: true })
mkdirSync('captures/planches', { recursive: true })

const browser = await chromium.launch()
const page = await browser.newPage({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  colorScheme: 'light',
})
await page.goto(`${base}#/anims`)
await page.waitForSelector('[data-anim]')
const ids = await page.$$eval('[data-anim]', (els) => els.map((e) => e.getAttribute('data-anim')))
const files = []
for (const id of ids) {
  const el = page.locator(`[data-anim="${id}"]`)
  await el.scrollIntoViewIfNeeded()
  const file = `${out}/${id}.png`
  await el.screenshot({ path: file })
  files.push(file)
}
await browser.close()

// planches de 6 (2 colonnes × 3 lignes), réduites, pour tout relire d'un coup d'œil
const W = 520
for (let p = 0; p * 6 < files.length; p++) {
  const group = files.slice(p * 6, p * 6 + 6)
  const imgs = await Promise.all(
    group.map(async (f) => {
      const buf = await sharp(f).resize({ width: W }).png().toBuffer()
      const meta = await sharp(buf).metadata()
      return { buf, h: meta.height ?? 0 }
    }),
  )
  const rowH = [0, 1, 2].map((r) => Math.max(0, ...imgs.slice(r * 2, r * 2 + 2).map((i) => i.h)))
  const height = rowH.reduce((a, b) => a + b, 0) + 40
  const composite = []
  let y = 10
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 2; c++) {
      const i = imgs[r * 2 + c]
      if (i) composite.push({ input: i.buf, left: 10 + c * (W + 10), top: y })
    }
    y += rowH[r] + 10
  }
  await sharp({
    create: { width: 2 * W + 30, height, channels: 3, background: '#ffffff' },
  })
    .composite(composite)
    .png()
    .toFile(`captures/planches/planche-${String(p + 1).padStart(2, '0')}.png`)
}
console.log(`${files.length} captures dans ${out}/, planches dans captures/planches/`)
