import { useCallback, useEffect, useRef, useState } from 'react'

export type DeviceKind = 'audio' | 'video'
type Issue = 'denied' | 'missing' | 'busy' | 'constraint' | 'aborted' | 'unsupported' | 'disconnected' | 'unexpected'
type DeviceState =
  | { status: 'idle' | 'requesting' | 'stopped' }
  | { status: 'active'; stream: MediaStream; deviceId: string }
  | { status: 'error'; issue: Issue }

export const deviceErrors: Record<Issue, string> = {
  denied: 'Erişim izni verilmedi. Tarayıcıda bu site için cihaz iznini aç ve tekrar dene.',
  missing: 'Cihaz bulunamadı. Bağlantısını ve işletim sistemi ayarlarını kontrol et.',
  busy: 'Cihaz okunamadı. Cihazı kullanan diğer uygulamaları kapat ve tekrar dene.',
  constraint: 'Seçilen cihaz kullanılamıyor. Tarayıcının varsayılan cihazıyla tekrar dene.',
  aborted: 'Cihaz isteği kesildi. Bağlantıyı kontrol edip tekrar dene.',
  unsupported: 'Cihaz erişimi kullanılamıyor. Güvenli bir bağlantı (HTTPS veya localhost) ve güncel bir tarayıcı kullan.',
  disconnected: 'Cihaz bağlantısı kesildi. Cihazı yeniden bağla ve tekrar dene.',
  unexpected: 'Cihaz etkinleştirilemedi. Tarayıcı ve cihaz ayarlarını kontrol edip tekrar dene.',
}

async function identifyError(error: unknown, kind: DeviceKind): Promise<Issue> {
  const name = error instanceof Error || error instanceof DOMException ? error.name : ''
  switch (name) {
    case 'NotAllowedError':
    case 'SecurityError': return 'denied'
    case 'NotFoundError': return 'missing'
    case 'NotReadableError': return 'busy'
    case 'OverconstrainedError': return 'constraint'
    case 'AbortError': return 'aborted'
    case 'NotSupportedError': {
      // Bazı tarayıcılarda engellenen cihaz isteği de bu adla dönebilir.
      try {
        const permission = await navigator.permissions?.query({ name: kind === 'audio' ? 'microphone' : 'camera' })
        return permission?.state === 'denied' ? 'denied' : 'unsupported'
      } catch {
        return 'unsupported'
      }
    }
    default: return 'unexpected'
  }
}

function stopTracks(stream: MediaStream) {
  for (const track of stream.getTracks()) track.stop()
}

export function useMediaDevice(kind: DeviceKind) {
  const [state, setState] = useState<DeviceState>({ status: 'idle' })
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([])
  const sequence = useRef(0)
  const owner = useRef<{ stream: MediaStream; detach: () => void } | null>(null)

  const release = useCallback(() => {
    sequence.current += 1
    const previous = owner.current
    owner.current = null
    if (previous) {
      previous.detach()
      stopTracks(previous.stream)
    }
  }, [])

  const stop = useCallback(() => {
    release()
    setState({ status: 'stopped' })
  }, [release])

  useEffect(() => {
    window.addEventListener('pagehide', stop)
    return () => {
      window.removeEventListener('pagehide', stop)
      release()
    }
  }, [release, stop])

  const stream = state.status === 'active' ? state.stream : null
  useEffect(() => {
    const media = navigator.mediaDevices
    if (!stream || !media?.enumerateDevices) return
    let current = true
    let enumeration = 0
    async function refresh() {
      const request = ++enumeration
      try {
        const available = await media.enumerateDevices()
        if (current && request === enumeration) {
          setDevices(available.filter((device) =>
            device.kind === `${kind}input` && device.deviceId && !['default', 'communications'].includes(device.deviceId),
          ))
        }
      } catch {
        if (current && request === enumeration) setDevices([])
      }
    }
    void refresh()
    media.addEventListener('devicechange', refresh)
    return () => {
      current = false
      media.removeEventListener('devicechange', refresh)
    }
  }, [kind, stream])

  async function start(deviceId = '') {
    release()
    const request = sequence.current
    const media = navigator.mediaDevices
    if (window.isSecureContext === false || !media?.getUserMedia) {
      setState({ status: 'error', issue: 'unsupported' })
      return
    }
    setState({ status: 'requesting' })
    const constraint = deviceId ? { deviceId: { exact: deviceId } } : true
    try {
      const acquired = await media.getUserMedia({
        audio: kind === 'audio' ? constraint : false,
        video: kind === 'video' ? constraint : false,
      })
      if (request !== sequence.current) {
        stopTracks(acquired)
        return
      }
      const track = acquired.getTracks().find((entry) => entry.kind === kind && entry.readyState === 'live')
      if (!track) {
        stopTracks(acquired)
        setState({ status: 'error', issue: 'missing' })
        return
      }
      function ended() {
        if (owner.current?.stream !== acquired) return
        release()
        setState({ status: 'error', issue: 'disconnected' })
      }
      track.addEventListener('ended', ended)
      owner.current = { stream: acquired, detach: () => track.removeEventListener('ended', ended) }
      setState({ status: 'active', stream: acquired, deviceId: track.getSettings().deviceId ?? deviceId })
    } catch (error) {
      if (request !== sequence.current) return
      const issue = await identifyError(error, kind)
      if (request === sequence.current) {
        release()
        setState({ status: 'error', issue })
      }
    }
  }

  function isLive() {
    return owner.current?.stream.getTracks().some((track) => track.kind === kind && track.readyState === 'live') ?? false
  }

  return { state, devices, start, stop, isLive }
}

export type MediaDeviceCheck = ReturnType<typeof useMediaDevice>
