/// <reference lib="dom" />

import { expect, test, type Page } from '@playwright/test'

test.use({
  launchOptions: { args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] },
  permissions: ['microphone', 'camera'],
  reducedMotion: 'reduce',
})

function button(page: Page, name: string) {
  return page.getByRole('button', { name, exact: true })
}

async function layout(page: Page, heading: string, screenshot?: string) {
  await expect(page.getByRole('heading', { name: heading, exact: true })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(await page.evaluate(() => innerWidth))
  const folder = process.env.FE_P12_SCREENSHOTS
  const width = page.viewportSize()?.width
  if (folder && screenshot && (width === 1440 || width === 375)) {
    await page.evaluate(async () => { await document.fonts.ready; window.scrollTo(0, 0) })
    await page.screenshot({ path: `${folder}/${screenshot}-${width}.png`, fullPage: true })
  }
}

async function navigateAccount(page: Page, path: string, name: string) {
  const toggle = button(page, 'Gezinme menüsünü aç')
  if (await toggle.isVisible()) {
    await toggle.press('Enter')
    await expect(page.getByRole('dialog')).toBeVisible()
  }
  await page.getByRole('navigation', { name: 'Ana gezinme' }).getByRole('link', { name, exact: true }).click()
  await expect(page).toHaveURL(new RegExp(`${path}$`))
  await expect(page.getByRole('dialog')).toHaveCount(0)
}

async function observe(page: Page) {
  const errors: string[] = []
  const writes: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  page.on('request', (request) => {
    if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(request.method())) writes.push(request.url())
  })
  await page.addInitScript(() => {
    const devices = navigator.mediaDevices
    const open = devices.getUserMedia.bind(devices)
    const streams: MediaStream[] = []
    let requests = 0
    Object.defineProperty(window, 'demoMedia', {
      get: () => ({ requests, active: streams.flatMap((stream) => stream.getTracks()).filter((track) => track.readyState === 'live').length }),
    })
    devices.getUserMedia = async (options) => {
      requests++
      const stream = await open(options)
      streams.push(stream)
      return stream
    }
  })
  return { errors, writes }
}

function deviceState(page: Page) {
  return page.evaluate(() => (window as Window & { demoMedia?: { requests: number; active: number } }).demoMedia)
}

for (const width of [1440, 768, 375, 320]) {
  test(`demo akışı ve ekran düzeni (${width} px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    const { errors, writes } = await observe(page)
    await page.goto('/giris')
    await layout(page, 'Tekrar hoş geldiniz')
    await page.getByLabel('E-posta adresi', { exact: true }).fill('aday@example.com')
    await page.getByLabel('Şifre', { exact: true }).fill('ornek-sifre')
    await button(page, 'Giriş Yap').click()
    await layout(page, 'Hoş geldiniz!', 'panel')
    await page.getByRole('link', { name: 'Özgeçmişlerimi Yönet' }).click()
    await layout(page, 'Özgeçmişlerim')
    await page.getByRole('button', { name: /Mülakatta Kullan · Ornek-Yazilim/ }).click()
    await layout(page, 'Yeni Mülakat')
    await expect(page.getByLabel('Özgeçmiş seçimi')).toHaveValue('ornek-cv-1')
    await page.getByLabel('Pozisyon', { exact: true }).selectOption('finans-uzmani')
    const camera = width === 1440 || width === 375
    await page.getByRole('radio', { name: camera ? 'Kameralı ve sesli mülakat' : 'Yalnızca sesli mülakat' }).check()
    await layout(page, 'Yeni Mülakat', 'yapilandirma')
    await button(page, 'Hazırlığa Geç').click()
    await layout(page, 'Mülakata Hazırlan', 'hazirlik')
    expect(await deviceState(page)).toEqual({ requests: 0, active: 0 })
    if (camera) await button(page, 'Kamerayı Etkinleştir').click()
    else await expect(button(page, 'Kamerayı Etkinleştir')).toHaveCount(0)
    await button(page, 'Mikrofonu Etkinleştir').click()
    await expect(button(page, 'Mülakatı Başlat')).toBeEnabled()
    await button(page, 'Mülakatı Başlat').click()
    await layout(page, 'Mülakat Odası')
    expect((await deviceState(page))?.active).toBe(0)
    await expect(button(page, 'Demo Mülakatı Başlat')).toBeDisabled()
    if (camera) {
      await button(page, 'Kamerayı Etkinleştir').click()
      await expect.poll(() => page.locator('video').evaluate((video) => video instanceof HTMLVideoElement ? video.videoWidth : 0)).toBeGreaterThan(0)
    }
    await button(page, 'Mikrofonu Etkinleştir').click()
    await expect(page.getByRole('meter')).toBeVisible()
    await button(page, 'Demo Mülakatı Başlat').click()
    await layout(page, 'Mülakat Odası', 'oda')
    for (let index = 2; index <= 5; index++) {
      // Oda, art arda ilerleme işlemlerini 400 ms boyunca yok sayar.
      await expect(async () => {
        const next = button(page, 'Sonraki Soru')
        if (await next.isVisible() && await page.getByText(`Soru ${index - 1} / 5`, { exact: true }).isVisible()) await next.click()
        await expect(page.getByText(`Soru ${index} / 5`, { exact: true })).toBeVisible({ timeout: 150 })
      }).toPass({ intervals: [100, 200, 400], timeout: 5000 })
    }
    await expect(async () => {
      const finish = button(page, 'Demo Mülakatı Tamamla')
      if (await finish.isVisible()) await finish.click()
      await expect(page.getByRole('heading', { name: 'Mülakatın Tamamlandı!' })).toBeVisible({ timeout: 150 })
    }).toPass({ intervals: [100, 200, 400], timeout: 5000 })
    await layout(page, 'Mülakatın Tamamlandı!')
    expect((await deviceState(page))?.active).toBe(0)
    await page.getByRole('link', { name: 'Geri Bildirim Raporu' }).click()
    await layout(page, 'Mülakat Geri Bildirim Raporu')
    await expect(page.getByText('Puan yok')).toBeVisible()
    await page.getByRole('main').getByRole('link', { name: 'Mülakat Geçmişi', exact: true }).click()
    await expect(page.getByRole('table')).toBeVisible()
    await layout(page, 'Mülakat Geçmişi', 'gecmis')
    await page.getByRole('link', { name: /Raporu İncele · Frontend Geliştirici/ }).click()
    await expect(page.getByRole('tab', { name: 'Genel Bakış' })).toBeVisible()
    await page.getByRole('tab', { name: 'Genel Bakış' }).press('End')
    await expect(page.getByRole('application', { name: 'Örnek ifade sınıfı dağılımı' })).toBeVisible()
    await layout(page, 'Mülakat Geri Bildirim Raporu', 'rapor')
    await page.goBack()
    await expect(page.getByRole('table')).toBeVisible()
    await page.goForward()
    await expect(page.getByRole('tablist')).toBeVisible()

    await navigateAccount(page, '/profil', 'Profilim')
    await layout(page, 'Profilim', 'profil')
    await button(page, 'Profili Düzenle').press('Enter')
    const name = page.getByLabel('Ad', { exact: true })
    await expect(name).toBeFocused()
    await name.fill('Çınar')
    await button(page, 'Değişiklikleri Kaydet').click()
    await expect(page.getByRole('banner').getByText('ÇK')).toBeVisible()
    await navigateAccount(page, '/ayarlar', 'Ayarlar')
    await layout(page, 'Ayarlar', 'ayarlar')
    await page.getByRole('radio', { name: 'Yalnızca sesli mülakat' }).check()
    await button(page, 'Tercihleri Kaydet').click()
    await navigateAccount(page, '/mulakat/yeni', 'Yeni Mülakat')
    await expect(page.getByRole('radio', { name: camera ? 'Kameralı ve sesli mülakat' : 'Yalnızca sesli mülakat' })).toBeChecked()
    await page.getByRole('link', { name: 'İptal', exact: true }).click()
    // Mobil menü sayfa değişince kapanır; geçiş bitmeden açılmamalı.
    await layout(page, 'Hoş geldiniz!')
    await navigateAccount(page, '/mulakat/yeni', 'Yeni Mülakat')
    await expect(page.getByRole('radio', { name: 'Yalnızca sesli mülakat' })).toBeChecked()
    await expect(page.getByLabel('Özgeçmiş seçimi')).toHaveValue('')
    expect(await deviceState(page)).toEqual({ requests: camera ? 4 : 2, active: 0 })

    await page.reload()
    await expect(page.getByRole('banner').getByText('ÖK')).toBeVisible()
    await expect(page.getByRole('radio', { name: 'Yalnızca sesli mülakat' })).not.toBeChecked()
    await page.goto('/kayit')
    await layout(page, 'Hesabınızı oluşturun')
    await page.goto('/tasarim-sistemi')
    await layout(page, 'Tasarım sistemi')
    expect(errors).toEqual([])
    expect(writes).toEqual([])
  })
}

test('izin reddi, geri dönüş, eksik durum ve boş geçmiş', async ({ page }) => {
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => Promise.reject(new DOMException('Test', 'NotAllowedError'))
  })
  await page.goto('/mulakat/yeni')
  await page.getByLabel('Pozisyon', { exact: true }).selectOption('finans-uzmani')
  await page.getByRole('radio', { name: 'Kameralı ve sesli mülakat' }).check()
  await button(page, 'Hazırlığa Geç').click()
  await button(page, 'Kamerayı Etkinleştir').click()
  await expect(page.getByRole('alert')).toContainText('Erişim izni verilmedi')
  await button(page, 'Yalnızca Sesliye Geç').click()
  await button(page, 'Mikrofonu Etkinleştir').click()
  await expect(page.getByRole('alert')).toContainText('Erişim izni verilmedi')
  await expect(button(page, 'Mülakatı Başlat')).toBeDisabled()
  await page.getByRole('link', { name: 'Ayarları Düzenle' }).click()
  await expect(page.getByRole('radio', { name: 'Yalnızca sesli mülakat' })).toBeChecked()
  await page.getByRole('link', { name: 'İptal', exact: true }).click()
  await page.goto('/mulakat/hazirlik')
  await expect(page.getByText('Geçerli bir mülakat yapılandırması yok.')).toBeVisible()
  await page.goto('/mulakat/oturum/yok')
  await expect(page.getByText('Geçerli bir demo oturumu bulunamadı.')).toBeVisible()
  await page.goto('/mulakat/yok/tamamlandi')
  await expect(page.getByText('Bu oturum için geçerli bir özet bulunamadı.')).toBeVisible()
  await page.goto('/mulakat/yok/rapor')
  await expect(page.getByText('Bu mülakat için rapor bulunamadı.')).toBeVisible()
  await page.goto('/gecmis?durum=yeni')
  await expect(page.getByText('Henüz geçmiş mülakat yok.')).toBeVisible()
  await page.goto('/yok')
  await expect(page.getByRole('heading', { name: 'Sayfa bulunamadı' })).toBeVisible()
})

test('sağlık ekranı API hatası, veritabanı kesintisi ve yeniden denemeyi ayırır', async ({ page }) => {
  const endpoint = '**/api/v1/health'
  await page.route(endpoint, (route) => route.abort())
  await page.goto('/')
  await expect(page.getByTestId('api-status')).toHaveText('ulaşılamıyor')
  await expect(page.getByTestId('db-status')).toHaveText('bilinmiyor')
  await page.unroute(endpoint)
  await page.route(endpoint, (route) => route.fulfill({ json: { status: 'degraded', database: 'unavailable', test_mode: true } }))
  await button(page, 'Yeniden dene').click()
  await expect(page.getByTestId('api-status')).toHaveText('bağlı')
  await expect(page.getByTestId('db-status')).toHaveText('ulaşılamıyor')
  await page.unroute(endpoint)
  await button(page, 'Yeniden dene').click()
  await expect(page.getByTestId('db-status')).toHaveText('bağlı')
})
