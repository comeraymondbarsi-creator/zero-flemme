// Captures Playwright des écrans de séance (390 × 844), pour vérifier l'interface.
// npm run dev, puis : node scripts/capture-screens.mjs [dossier]
import { mkdirSync } from 'node:fs'
import { chromium } from 'playwright'

const dir = process.argv[2] ?? 'captures/ecrans'
const base = process.argv[3] ?? 'http://localhost:5173/'
mkdirSync(dir, { recursive: true })
const browser = await chromium.launch()
const page = await browser.newPage({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  colorScheme: process.env.SCHEME === 'dark' ? 'dark' : 'light',
})
let n = 0
const shot = async (name, full = false) => {
  await page.waitForTimeout(400)
  await page.screenshot({
    path: `${dir}/${String(++n).padStart(2, '0')}-${name}.png`,
    fullPage: full,
  })
}
const click = (text) => page.getByRole('button', { name: text, exact: true }).first().click()

await page.goto(base)
// nouveau profil
await page.getByPlaceholder('Ton prénom ou pseudo').fill('Léo')
await click('Créer mon profil')
await click('Suivant')
await click('Suivant')
await click('Suivant')
await click('Passer, je commence facile')
await click('Voir l’accueil')
await shot('accueil')
// Prépare-toi
await click('C’est parti')
await shot('prepare')
await page.locator('.ov.prep').evaluate((e) => e.scrollTo(0, e.scrollHeight))
await shot('prepare-bas2')
await click('Je suis prêt')
await shot('decompte')
await page.waitForTimeout(5600)
await shot('echauffement-1')
await click('Passer')
await shot('echauffement-2-attente')
await page.getByRole('button', { name: /Go : démarrer/ }).click()
await page.waitForTimeout(300)
await shot('3-2-1')
for (let i = 0; i < 4; i++) await click('Passer')
await shot('decouverte')
await page.locator('.ov').evaluate((e) => e.scrollTo(0, 900))
await shot('decouverte-bas')
await click('J’ai compris')
await shot('serie')
await click('Revoir le mouvement')
await shot('revoir')
await click('Reprendre la séance')
await click('Pause')
await shot('pause')
await click('Reprendre')
await browser.close()
console.log(`${n} captures dans ${dir}`)
