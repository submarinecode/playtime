import { chromium } from 'playwright-core'

const executablePath = process.env.CHROME_PATH || '/usr/bin/google-chrome-stable'
const base = process.env.PLAYTIME_URL || 'http://127.0.0.1:5173/'

const browser = await chromium.launch({
  executablePath,
  headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'],
})
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
const failures = []
page.on('pageerror', (error) => failures.push(error.message))

await page.goto(base, { waitUntil: 'networkidle', timeout: 60000 })
await page.waitForFunction(() => window.__playtime, { timeout: 20000 })
async function tick() {
  // Headless Chrome only advances the WebGL frame when it has to paint.
  await page.screenshot({ path: '/tmp/playtime-frame.png' })
}

await page.keyboard.press('Enter')
await tick()
await page.waitForFunction(() => window.__playtime.getSnap().started)

const before = await page.evaluate(() => ({ x: window.__playtime.runtime.x, z: window.__playtime.runtime.z }))
await page.keyboard.down('w')
await tick()
await tick()
await page.keyboard.up('w')
const after = await page.evaluate(() => ({ x: window.__playtime.runtime.x, z: window.__playtime.runtime.z }))
if (Math.hypot(after.x - before.x, after.z - before.z) < 0.2) {
  throw new Error(`WASD did not move the visitor (${JSON.stringify(before)} -> ${JSON.stringify(after)})`)
}

async function tap(location, x, z, y = 0) {
  await page.evaluate((spot) => {
    const api = window.__playtime
    api.setSnap({ location: spot.location, started: true, veil: false, paused: false })
    const runtime = api.runtime
    runtime.x = spot.x
    runtime.y = spot.y
    runtime.z = spot.z
    runtime.speed = 0
    runtime.portalArm = 4
    runtime.keys.delete('e')
    runtime.eWas = false
  }, { location, x, y, z })
  await tick()
  await page.keyboard.down('e')
  await tick()
  await page.keyboard.up('e')
  await tick()
}

await tap('office', 10, -13.5)
await tap('expo', -8, -5.2)
await tap('expo', 0, -5.1)
await tap('expo', 8, -5.05)
await tap('apartments', -14.9 + 2 * (7.15 + 0.28) + 7.15 / 2, 0.9)
await tap('restaurant', 8.2, 2.1)
await tap('restaurant', -1.2, 4.6)
await tap('restaurant', -6.2, 3.5)
await tap('restaurant', -12.1, 1.2)
await tap('restaurant', 4.2, -7.4)

const snap = await page.evaluate(() => window.__playtime.getSnap())
const expected = ['giffard', 'door', 'broom', 'column', 'friend', 'carpet', 'chairs', 'tables', 'lights', 'sign', 'party']
const missing = expected.filter((key) => !snap[key])
if (missing.length || failures.length) {
  console.error({ missing, failures, toast: snap.toast })
  await browser.close()
  process.exit(1)
}
console.log('playthrough ok', expected.join(', '))
await browser.close()
