export function emailError(form: HTMLFormElement, value: FormDataEntryValue | null) {
  if (!value) return 'E-posta adresinizi girin.'
  const input = form.elements.namedItem('email')
  if (input instanceof HTMLInputElement && input.validity.typeMismatch) {
    return 'Geçerli bir e-posta adresi girin.'
  }
}

export function focusFirstError(form: HTMLFormElement, name: string) {
  requestAnimationFrame(() => {
    const field = form.elements.namedItem(name)
    if (field instanceof HTMLInputElement) field.focus()
  })
}
