import { expect, test } from '@playwright/test'

test('variant pricing, availability and cart handoff', async ({ page }) => {
  await page.goto('/products/classic-cotton-tee')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await page.waitForTimeout(600)

  await page.getByRole('button', { name: 'M', exact: true }).click()
  await page.getByRole('button', { name: /Oversized/ }).click()
  await expect(page.getByText('SKU CT-M-OVS')).toBeVisible()
  await expect(page.getByText('$32.00').first()).toBeVisible()

  await page.getByRole('button', { name: /^XL/ }).click()
  await expect(page.getByText('This variant is currently unavailable.')).toBeVisible()
  await expect(page.getByRole('button', { name: /Add blank to bag/ })).toBeDisabled()

  await page.getByRole('button', { name: 'M', exact: true }).click()
  await page.getByRole('button', { name: /Oversized/ }).click()
  await page.getByRole('button', { name: /Chest embroidery/ }).click()
  await expect(page.getByText('$40.00').first()).toBeVisible()

  await page.getByRole('button', { name: /Add blank to bag/ }).click()
  await page.goto('/cart')
  await expect(page.getByText('Classic Cotton Tee')).toBeVisible()
  await expect(page.getByText('$40.00').first()).toBeVisible()
})
