import { expect, test } from '@playwright/test'

test('web, API ve veritabanı uçtan uca bağlı', async ({ page }) => {
  await page.goto('/')

  await expect(page.getByRole('heading', { name: '3D Mülakat Simülatörü' })).toBeVisible()
  await expect(page.getByTestId('api-status')).toHaveText('bağlı')
  await expect(page.getByTestId('db-status')).toHaveText('bağlı')
  await expect(page.getByTestId('test-mode')).toHaveText('açık')
})
