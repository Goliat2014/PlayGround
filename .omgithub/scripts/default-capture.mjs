import { paceFrames } from './capture-pace.mjs'
import { startForCapture } from './capture-start.mjs'
import captures from './wip-screenshots.cjs'
import { createRequire } from 'node:module'
import { existsSync, readFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
const runtime = join(process.env.HOME, '.local/share/omgithub-playwright')
const require = createRequire(join(runtime, 'package.json'))
const { chromium } = require('playwright')
captures.instrument({ chromium })
const config = JSON.parse(readFileSync(join(runtime, process.platform === 'darwin' ? 'metal.json' : 'linux.json'), 'utf8'))
if (process.platform === 'linux') process.env.DISPLAY ||= ':' + readFileSync(join(runtime, 'display'), 'utf8').trim()
const url = process.env.CAPTURE_URL, output = process.env.CAPTURE_DIR
if (!url || !output) throw new Error('Set CAPTURE_URL and CAPTURE_DIR.')
mkdirSync(output, { recursive: true })
// A heavy 3D game can freeze a page on two CPUs without a graphics card. After one timeout,
// later captures in this build leave pauses between slow frames and wait longer.
const slowFile = process.env.OPENCODE_WEB_DIR ? join(process.env.OPENCODE_WEB_DIR, 'capture-slow') : ''
const slow = Boolean(slowFile) && existsSync(slowFile), patience = slow ? 4 : 1
const transient = error => { throw Object.assign(error, { exitCode: 75 }) }
let browser
try {
  browser = await chromium.launch({ ...config.browser.launchOptions, timeout: 30000 }).catch(transient)
  for (const [name, width, height] of [['desktop', 1440, 900], ['mobile', 390, 844]]) {
    const page = await browser.newPage({ viewport: { width, height } }).catch(transient)
    page.setDefaultTimeout(30000 * patience)
    if (slow) await page.addInitScript(paceFrames)
    const failures = []
    page.on('pageerror', error => { console.error(error.message); failures.push(error.message) })
    page.on('response', response => { if (response.status() >= 400 && new URL(response.url()).origin === new URL(url).origin) failures.push(`HTTP ${response.status()}: ${response.url()}`) })
    const response = await page.goto(url, { waitUntil: 'load', timeout: 45000 * patience }).catch(transient)
    if (!response?.ok()) throw Object.assign(new Error(`HTTP ${response?.status()} loading preview`), { exitCode: !response || [408, 429, 500, 502, 503, 504].includes(response.status()) ? 75 : 1 })
    await page.locator(process.env.CAPTURE_READY_SELECTOR || 'body').waitFor({ state: 'visible' })
    await page.waitForFunction(() => document.fonts.status === 'loaded')
    const start = await startForCapture(page, {
      ...(slow ? { timeout: 20000, clickTimeout: 20000 } : {}),
      enabled: process.env.CAPTURE_AUTO_START !== 'false',
      selector: process.env.CAPTURE_START_SELECTOR || ''
    })
    console.log(`Capture ${name}: auto-start ${start.clicked ? 'clicked' : start.reason}`)
    await page.waitForTimeout(1000)
    await page.screenshot({ path: join(output, `final-${name}.png`), timeout: 30000 * patience }).catch(error => {
      if (error.name === 'TimeoutError' || !browser.isConnected()) transient(error)
      throw error
    })
    if (process.env.CAPTURE_STRICT === '1' && failures.length) throw new Error(`Published build failed: ${failures.join('; ')}`)
    await page.close()
  }
} catch (error) { console.error(error); process.exitCode = error.exitCode || 1
  if (error.name === 'TimeoutError' && slowFile && !slow) { writeFileSync(slowFile, ''); process.exitCode = 75; console.error('The page is slow to draw; the next capture leaves pauses between frames.') }
}
finally { await browser?.close().catch(error => { console.error(error); process.exitCode ||= 75 }) }
