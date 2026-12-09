import { readFileSync } from 'node:fs'

import { expect, test } from '@playwright/test'

test.use({ viewport: { width: 1440, height: 1000 } })

test('exports a vector PDF', async ({ page }) => {
  await page.goto('/studio/classic-cotton-tee')
  await expect(page.getByRole('button', { name: 'Export / print' })).toBeVisible()
  await page.waitForTimeout(1800)
  await page.locator('button', { hasText: 'Sunday Club' }).first().click()
  await page.waitForTimeout(600)

  await page.getByRole('button', { name: 'Export / print' }).click()
  // The proof mockup uses the raster preview pipeline; disable it to exercise vector PDF.
  await page.getByRole('switch').nth(1).click()
  await page.locator('#export-format').click()
  await page.getByRole('option', { name: 'PDF · print' }).click()

  const downloadPromise = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export', exact: true }).click()
  const download = await downloadPromise
  const path = await download.path()
  expect(path).toBeTruthy()

  const bytes = readFileSync(path!)
  const text = bytes.toString('latin1')
  expect(text.startsWith('%PDF')).toBe(true)
  expect(text).toContain('/Font')
  expect(text).toContain('Anton')
})
