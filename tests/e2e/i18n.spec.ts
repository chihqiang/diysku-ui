import { expect, test } from '@playwright/test'

test('loads localized catalog data from the API', async ({ page }) => {
  await page.goto('/products/classic-cotton-tee')
  await expect(page.getByRole('heading', { name: 'Classic Cotton Tee' })).toBeVisible()

  await page.getByRole('button', { name: 'Language' }).first().click()
  await page.getByRole('menuitem', { name: '中文' }).click()

  await expect(page.getByRole('heading', { name: '经典纯棉 T 恤' })).toBeVisible()
  await expect(page.getByText('每周都会想穿的那一件。')).toBeVisible()
})
