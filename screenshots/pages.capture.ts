// Captures every public page at two widths for the PR screenshot comment. Not a
// test of behavior: CI compares the images with the base branch and posts what
// changed. The dev-only /admin is not in the production build, so it isn't here.
import { mkdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { expect, test } from '@playwright/test'

const OUT = process.env.SCREENSHOTS_DIR ?? 'test-results/pages'
const SAMPLE = join(process.env.APP_DIR ?? '.', 'data/sample/league.json')

const PAGES = { home: '/', roster: '/roster', history: '/history', finances: '/finances' }
const WIDTHS = { desktop: 1280, phone: 390 }

test.beforeAll(() => mkdir(OUT, { recursive: true }))

for (const [size, width] of Object.entries(WIDTHS)) {
  for (const [name, path] of Object.entries(PAGES)) {
    test(`${name} ${size}`, async ({ page }) => {
      // A web font that didn't load would show every page as changed.
      const failed: string[] = []
      page.on('requestfailed', (request) => failed.push(request.url()))
      page.on('response', (response) => {
        if (!response.ok()) failed.push(`${response.status()} ${response.url()}`)
      })
      await page.setViewportSize({ width, height: 900 })
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await page.goto(path, { waitUntil: 'networkidle' })
      await page.evaluate(() => document.fonts.ready)
      expect(failed, 'requests that failed').toEqual([])
      // Stops a server already running on real data from being captured.
      const { name: league } = JSON.parse(await readFile(SAMPLE, 'utf8')) as { name: string }
      await expect(page).toHaveTitle(league)
      await page.screenshot({
        path: join(OUT, `${name}.${size}.png`),
        fullPage: true,
        animations: 'disabled',
        caret: 'hide',
      })
    })
  }
}
