import { expect, test } from '@playwright/test'

test.use({ viewport: { width: 1440, height: 1000 } })

async function waitForStudio(page: import('@playwright/test').Page): Promise<void> {
  await page.goto('/studio/classic-cotton-tee')
  await expect(page.getByRole('button', { name: 'Export / print' })).toBeVisible()
  await page.waitForTimeout(1800)
}

test.describe('design studio', () => {
  test('export, save, clear and import a design', async ({ page }) => {
    await waitForStudio(page)

    await page.locator('button', { hasText: 'Sunday Club' }).first().click()
    await page.waitForTimeout(600)

    await page.getByRole('button', { name: 'Export / print' }).click()
    await expect(page.getByRole('switch').nth(0)).toHaveAttribute('aria-checked', 'true')
    await expect(page.getByRole('switch').nth(1)).toHaveAttribute('aria-checked', 'true')
    const exportDownload = page.waitForEvent('download')
    await page.getByRole('button', { name: 'Export', exact: true }).click()
    const exported = await exportDownload
    expect(exported.suggestedFilename()).toMatch(/\.png$/)

    await page.getByRole('button', { name: 'File', exact: true }).click()
    const saveDownload = page.waitForEvent('download')
    await page.getByText('Save as file').click()
    const saved = await saveDownload
    expect(saved.suggestedFilename()).toMatch(/\.diys\.json$/)
    const savedPath = await saved.path()
    expect(savedPath).toBeTruthy()

    await page.getByRole('button', { name: 'File', exact: true }).click()
    await page.getByText('Clear current surface').click()
    await page.getByRole('button', { name: 'Layers', exact: true }).click()
    await expect(page.getByText('No layers yet')).toBeVisible()

    await page.getByRole('button', { name: 'File', exact: true }).click()
    const chooserPromise = page.waitForEvent('filechooser')
    await page.getByText('Import design file').click()
    const chooser = await chooserPromise
    await chooser.setFiles(savedPath!)
    await page.waitForTimeout(1000)

    await expect(page.getByText('CLUB', { exact: true })).toBeVisible()
  })

  test('adjusts a text path and switches products', async ({ page }) => {
    await waitForStudio(page)
    await page.getByRole('button', { name: 'Text', exact: true }).click()
    await page.getByRole('button', { name: 'Curved', exact: true }).click()
    await page.waitForTimeout(500)

    const pathSlider = page.getByRole('slider', { name: 'Path intensity' })
    await expect(pathSlider).toBeVisible()
    await pathSlider.focus()
    await page.keyboard.press('ArrowLeft')
    await page.keyboard.press('ArrowLeft')

    await page.getByRole('button', { name: 'Product', exact: true }).click()
    const selector = page.locator('aside').first().getByRole('combobox')
    await selector.click()
    await page.getByRole('option', { name: 'Heavyweight Hoodie' }).click()
    await expect(page).toHaveURL(/heavyweight-hoodie/)
    await expect(page.getByText('Heavyweight Hoodie').first()).toBeVisible()
  })

  test('opens help and zooms the canvas', async ({ page }) => {
    await waitForStudio(page)
    await page.getByRole('button', { name: 'Studio help' }).click()
    await expect(page.getByText('Keyboard shortcuts')).toBeVisible()
    await page.getByRole('button', { name: 'Close dialog' }).click()

    await page.getByRole('button', { name: 'Zoom in' }).click()
    await expect(page.getByText('110%')).toBeVisible()
    await page.getByRole('button', { name: 'Fit to screen' }).click()
    await expect(page.getByText('100%')).toBeVisible()
  })

  test('allows crop marks and mockup proof together', async ({ page }) => {
    await waitForStudio(page)
    await page.getByRole('button', { name: 'Export / print' }).click()

    const switches = page.getByRole('switch')
    await expect(switches.nth(0)).toHaveAttribute('aria-checked', 'true')
    await expect(switches.nth(1)).toHaveAttribute('aria-checked', 'true')

    await switches.nth(0).click()
    await expect(switches.nth(0)).toHaveAttribute('aria-checked', 'false')
    await expect(switches.nth(1)).toHaveAttribute('aria-checked', 'true')

    await switches.nth(0).click()
    await switches.nth(1).click()
    await expect(switches.nth(0)).toHaveAttribute('aria-checked', 'true')
    await expect(switches.nth(1)).toHaveAttribute('aria-checked', 'false')
  })

  test('shares a design and reopens the link', async ({ page }) => {
    await waitForStudio(page)
    await page.locator('button', { hasText: 'Sunday Club' }).first().click()
    await page.waitForTimeout(600)

    await page.getByRole('button', { name: 'Share design' }).click()
    await page.getByRole('button', { name: 'Create link' }).click()
    const linkInput = page.locator('[role=dialog] input[readonly]')
    await expect(linkInput).toHaveValue(/share=/, { timeout: 10000 })
    const link = await linkInput.inputValue()

    await page.goto(link)
    await page.waitForTimeout(2200)
    await page.getByRole('button', { name: 'Layers', exact: true }).click()
    await expect(page.getByText('SUNDAY', { exact: true })).toBeVisible()
  })
})
