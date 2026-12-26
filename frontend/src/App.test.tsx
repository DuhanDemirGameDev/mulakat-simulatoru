import { fireEvent, render, screen } from '@testing-library/react'
import { expect, test, vi } from 'vitest'

import { App } from './App'
import type { Health } from './api/client'

const reply = (health: Health) => new Response(JSON.stringify(health), { status: 200 })

test('servisler çalışırken bağlı durumunu gösterir', async () => {
  const health: Health = { status: 'ok', database: 'ok', test_mode: true }
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(reply(health)))
  render(<App />)

  expect(await screen.findByTestId('test-mode')).toHaveTextContent('açık')
  expect(screen.getByTestId('api-status')).toHaveTextContent('bağlı')
  expect(screen.getByTestId('db-status')).toHaveTextContent('bağlı')
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
})

test('veritabanı kapalıyken API ile karıştırmaz', async () => {
  const health: Health = { status: 'degraded', database: 'unavailable', test_mode: true }
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(reply(health)))
  render(<App />)

  expect(await screen.findByRole('alert')).toBeInTheDocument()
  expect(screen.getByTestId('api-status')).toHaveTextContent('bağlı')
  expect(screen.getByTestId('db-status')).toHaveTextContent('ulaşılamıyor')
})

test('MUL_Error_01: bağlantı yoksa açıklar ve yeniden denetir', async () => {
  const fetchMock = vi
    .fn()
    .mockRejectedValueOnce(new TypeError('ağ yok'))
    .mockResolvedValueOnce(reply({ status: 'ok', database: 'ok', test_mode: true }))
  vi.stubGlobal('fetch', fetchMock)
  render(<App />)

  fireEvent.click(await screen.findByRole('button', { name: 'Yeniden dene' }))

  expect(await screen.findByTestId('test-mode')).toBeInTheDocument()
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
})
