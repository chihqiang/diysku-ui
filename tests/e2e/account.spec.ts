import { DEMO_CUSTOMER_EMAIL } from '../../src/constants/app'
import { expect, test } from '@playwright/test'

test.use({ viewport: { width: 1440, height: 1000 } })

test('filters saved designs by name', async ({ page }) => {
  await page.goto('/login')
  await page.getByRole('button', { name: `Customer · ${DEMO_CUSTOMER_EMAIL}` }).click()
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  await page.waitForTimeout(900)

  await page.goto('/studio/classic-cotton-tee')
  await expect(page.getByRole('button', { name: 'Export / print' })).toBeVisible()
  await page.waitForTimeout(1800)
  await page.locator('button', { hasText: 'Sunday Club' }).first().click()
  await page
    .locator('header')
    .first()
    .getByRole('button', { name: /^Save$/ })
    .click()
  await page.waitForTimeout(900)

  await page.goto('/account/designs')
  await expect(page.getByRole('heading', { name: 'Saved designs' })).toBeVisible()
  const search = page.getByRole('searchbox', { name: 'Search designs' })
  await search.fill('not-a-design')
  await expect(page.getByText('No designs match')).toBeVisible()
  await page.getByRole('button', { name: 'Clear filters' }).first().click()
  await expect(page.getByText('Classic Cotton Tee design')).toBeVisible()
})
