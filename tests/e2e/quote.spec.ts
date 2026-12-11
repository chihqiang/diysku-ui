import { expect, test } from '@playwright/test'

test.use({ viewport: { width: 1440, height: 1000 } })
test.setTimeout(90_000)

async function signIn(
  page: import('@playwright/test').Page,
  who: 'customer' | 'admin',
): Promise<void> {
  await page.goto('/login')
  await page
    .getByRole('button', {
      name: who === 'customer' ? /Customer · demo@diysku.dev/ : /Admin · admin@diysku.dev/,
    })
    .click()
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  await page.waitForTimeout(900)
}

test('submits, quotes, accepts and pays an outline request', async ({ page }) => {
  await signIn(page, 'customer')
  await page.goto('/outline')
  await page.locator('input[type=file]').setInputFiles('tests/fixtures/outline-circle.png')
  await expect(page.getByText(/\d+ × \d+ px/)).toBeVisible({ timeout: 20000 })

  await page.getByRole('button', { name: 'Request a quote' }).click()
  await page.locator('[role=dialog] textarea').fill('Please quote for a 10 cm sticker.')
  await page.getByRole('button', { name: 'Submit request' }).click()
  await expect(page).toHaveURL(/\/account\/outline-requests\//, { timeout: 15000 })
  const detailUrl = page.url()
  await expect(page.getByText('Awaiting review')).toBeVisible()

  await page.getByRole('button', { name: 'Sign out' }).click()
  await signIn(page, 'admin')
  await page.goto('/admin/outline-requests')
  await expect(page.getByText('Awaiting review').first()).toBeVisible({ timeout: 15000 })
  await page.getByRole('button', { name: 'Review request' }).first().click()
  await page.getByPlaceholder('Price in USD').fill('50')
  await page.getByPlaceholder('Business days').fill('5')
  await page.locator('textarea').fill('Simple cut, single colour.')
  await page.getByRole('button', { name: 'Send quote' }).click()
  await expect(page.locator('[role=dialog]')).toBeHidden({ timeout: 10000 })

  await page.getByRole('button', { name: 'Sign out' }).click()
  await signIn(page, 'customer')
  await page.goto(detailUrl)
  await expect(page.getByText('Quote ready. Review and accept to continue.')).toBeVisible({
    timeout: 15000,
  })
  await page.getByRole('button', { name: 'Accept quote' }).click()
  await expect(page.getByRole('button', { name: 'Pay and create order' })).toBeVisible({
    timeout: 10000,
  })
  await page.getByRole('button', { name: 'Pay and create order' }).click()
  await expect(page.getByText(/^OUT-\d+$/)).toBeVisible({ timeout: 15000 })
})
