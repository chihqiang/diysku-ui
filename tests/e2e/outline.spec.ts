import { readFileSync } from 'node:fs'

import { expect, test } from '@playwright/test'
import { strFromU8, unzipSync } from 'fflate'

test.use({ viewport: { width: 1440, height: 1000 } })

test('traces an uploaded transparent image locally', async ({ page }) => {
  await page.goto('/outline')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Trace an outline')
  await expect(
    page.getByText('Choose a transparent PNG or WebP. Processing stays in this browser.'),
  ).toBeVisible()

  await page.locator('input[type=file]').setInputFiles('tests/fixtures/outline-circle.png')

  await expect(page.getByText(/\d+ × \d+ px/)).toBeVisible({ timeout: 20000 })
  const downloadPromise = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download outline SVG' }).click()
  const download = await downloadPromise
  expect(download.suggestedFilename()).toMatch(/\.svg$/)

  const path = await download.path()
  const content = path ? await (await import('node:fs/promises')).readFile(path, 'utf8') : ''
  expect(content).toContain('<path')
  expect(content).toContain('stroke="#ff00ff"')

  const innerDownload = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download inner' }).click()
  expect((await innerDownload).suggestedFilename()).toMatch(/-inner\.png$/)

  const outerSlider = page.getByRole('slider').nth(1)
  await outerSlider.focus()
  await page.keyboard.press('ArrowRight')
  await expect(page.getByRole('button', { name: 'Download outer' })).toBeVisible({ timeout: 15000 })
  const outerDownload = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download outer' }).click()
  expect((await outerDownload).suggestedFilename()).toMatch(/-outer\.svg$/)

  const zipDownload = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download all (.zip)' }).click()
  const zip = await zipDownload
  expect(zip.suggestedFilename()).toMatch(/\.zip$/)
  const zipPath = await zip.path()
  const entries = unzipSync(new Uint8Array(readFileSync(zipPath!)))
  expect(Object.keys(entries)).toEqual(
    expect.arrayContaining(['svg.svg', 'svg_real.svg', 'mask.png', 'inner.png', 'final.png']),
  )
  expect(strFromU8(entries['svg.svg']!)).toContain('<path')

  await page.getByRole('switch', { name: 'Punch hole' }).click()
  await page.waitForTimeout(1200)
  await expect(page.getByText('12%')).toBeVisible({ timeout: 15000 })
  const holeDownload = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download outline SVG' }).click()
  const holeSvg = await (await holeDownload).path()
  expect(
    holeSvg ? await (await import('node:fs/promises')).readFile(holeSvg, 'utf8') : '',
  ).toContain('<circle')

  await page.getByRole('switch', { name: 'Keep original size (max 3000px)' }).click()
  await page.getByRole('switch', { name: 'Trim empty edges' }).click()
  await page.waitForTimeout(1500)
  await expect(page.getByText('240 × 240 px')).toBeVisible({ timeout: 15000 })
})

test('keeps all independent subjects when enabled', async ({ page }) => {
  await page.goto('/outline')
  await page.locator('input[type=file]').setInputFiles('tests/fixtures/outline-two-subjects.png')
  await expect(page.getByText(/\d+ × \d+ px/)).toBeVisible({ timeout: 20000 })

  await page.getByRole('switch', { name: 'Keep all subjects' }).click()
  await page.waitForTimeout(1200)
  const downloadPromise = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download outline SVG' }).click()
  const path = await (await downloadPromise).path()
  const svg = path ? await (await import('node:fs/promises')).readFile(path, 'utf8') : ''
  expect((svg.match(/\bM /g) ?? []).length).toBeGreaterThanOrEqual(2)
})
