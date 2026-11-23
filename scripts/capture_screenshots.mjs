import { chromium } from '../frontend/node_modules/playwright-core/index.mjs'
import { mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const output = new URL('../docs/screenshots/', import.meta.url)
await mkdir(output, { recursive: true })
const browser = await chromium.launch({
  executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  headless: true,
})
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 })
const page = await context.newPage()

await page.goto('http://localhost:5174/', { waitUntil: 'networkidle' })
await page.screenshot({ path: fileURLToPath(new URL('landing.png', output)), fullPage: false })

await page.goto('http://localhost:5174/auth', { waitUntil: 'networkidle' })
await page.getByLabel('Email address').fill('demo@example.com')
await page.getByLabel('Master password').fill('CipherJournalDemo!2026')
await page.getByRole('button', { name: 'Derive keys and sign in' }).click()
await page.waitForURL('**/app')

await page.getByRole('link', { name: 'Encrypted search' }).click()
await page.getByLabel('Encrypted search keyword').fill('security')
await page.getByRole('button', { name: 'Generate token and search' }).click()
await page.getByText(/encrypted record matched/).waitFor()
await page.screenshot({ path: fileURLToPath(new URL('encrypted-search.png', output)), fullPage: false })

await page.getByRole('link', { name: 'Security lab' }).click()
await page.getByRole('button', { name: 'Run four experiments' }).click()
await page.getByText('Corrupted authentication tag').waitFor()
await page.screenshot({ path: fileURLToPath(new URL('security-lab.png', output)), fullPage: false })

await browser.close()
console.log('Captured three verified application screenshots.')

