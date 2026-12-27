import { fireEvent, render, screen } from '@testing-library/react'
import { expect, test, vi } from 'vitest'

import { Button } from './button'
import { Checkbox } from './checkbox'
import { Input } from './input'
import { Label } from './label'

test('yüklenen düğme tekrar tetiklenmez ve meşgul durumunu bildirir', () => {
  const onClick = vi.fn()
  render(<Button loading onClick={onClick}>Kaydediliyor…</Button>)

  const button = screen.getByRole('button', { name: 'Kaydediliyor…' })
  expect(button).toBeDisabled()
  expect(button).toHaveAttribute('aria-busy', 'true')
  fireEvent.click(button)
  expect(onClick).not.toHaveBeenCalled()
})

test('girdi, etiketi ve doğrulama açıklamasıyla ilişkilendirilir', () => {
  render(
    <>
      <Label htmlFor="email">E-posta</Label>
      <Input id="email" aria-invalid="true" aria-describedby="email-error" />
      <p id="email-error">Geçerli bir adres girin.</p>
    </>,
  )

  const input = screen.getByRole('textbox', { name: 'E-posta' })
  expect(input).toBeInvalid()
  expect(input).toHaveAccessibleDescription('Geçerli bir adres girin.')
})

test('onay kutusu etiketiyle açılır ve devre dışı durumdayken değişmez', () => {
  const { rerender } = render(
    <>
      <Checkbox id="mic" />
      <Label htmlFor="mic">Mikrofon hazır</Label>
    </>,
  )

  const checkbox = screen.getByRole('checkbox', { name: 'Mikrofon hazır' })
  fireEvent.click(screen.getByText('Mikrofon hazır'))
  expect(checkbox).toBeChecked()

  rerender(
    <>
      <Checkbox id="mic" disabled />
      <Label htmlFor="mic">Mikrofon hazır</Label>
    </>,
  )
  fireEvent.click(screen.getByText('Mikrofon hazır'))
  expect(checkbox).toBeDisabled()
  expect(checkbox).toBeChecked()
})
