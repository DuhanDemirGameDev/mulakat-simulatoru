import type { components } from './schema'

export type Health = components['schemas']['HealthResponse']

export async function fetchHealth(signal?: AbortSignal): Promise<Health> {
  const response = await fetch('/api/v1/health', { signal })
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  return (await response.json()) as Health
}
