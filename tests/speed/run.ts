// usage: node tests/speed/run.ts [day|night] [address]
// Three visits on a slow computer: 1366 x 768, four times slowed down, no graphics card. How to call it: README.md.
import { chromium } from '@playwright/test'

const [sky = 'day', site = 'http://localhost:8787'] = process.argv.slice(2)
const SECONDS = 6

const browser = await chromium.launch({ channel: 'chromium' })
const visit = async () => {
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 } })
  const devtools = await page.context().newCDPSession(page)
  await devtools.send('Emulation.setCPUThrottlingRate', { rate: 4 })
  await page.goto(`${site}/?sky=${sky}`)
  await page.waitForTimeout(SECONDS * 1000)
  const seen = await page.evaluate(async (seconds) => {
    const observer = new PerformanceObserver(() => {})
    observer.observe({ type: 'longtask', buffered: true })
    const tasks = observer.takeRecords()
    const pictures = await new Promise<number>((done) => {
      const end = performance.now() + seconds * 1000
      let count = 0
      const next = () => {
        count += 1
        if (performance.now() < end) {
          requestAnimationFrame(next)
        } else {
          done(count / seconds)
        }
      }
      requestAnimationFrame(next)
    })
    return {
      'pictures a second': Math.round(pictures),
      'blocked in the first 6 s (ms)': Math.round(
        tasks
          .filter((task) => task.startTime < 6000)
          .reduce((sum, task) => sum + Math.max(0, task.duration - 50), 0),
      ),
      'paused itself': document.documentElement.classList.contains('paused'),
    }
  }, SECONDS)
  await page.close()
  return seen
}
console.table([await visit(), await visit(), await visit()])
await browser.close()
