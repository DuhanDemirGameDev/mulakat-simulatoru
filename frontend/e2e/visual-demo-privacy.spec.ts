import { expect, test } from '@playwright/test'

test('uygulama içi gezinmeyle açılan demo aynı köken bağlantı ilkesini korur', async ({ page }) => {
  const response = await page.goto('/')
  expect(response?.headers()['content-security-policy']).toBe("connect-src 'self'")
  await expect(page.getByTestId('api-status')).toHaveText('bağlı')

  await page.evaluate(() => {
    history.pushState(history.state, '', '/gorsel-demo')
    dispatchEvent(new PopStateEvent('popstate', { state: history.state }))
  })
  await expect(page.getByRole('heading', { name: 'Görsel Analiz Demosu' })).toBeVisible()
  await expect(page.getByRole('status', { name: 'Kamera durumu' })).toHaveText('Kamera kapalı')
})
