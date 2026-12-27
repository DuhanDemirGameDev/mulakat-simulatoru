import { useEffect, useRef, useState } from 'react'

import { Button } from '@/components/ui/button'

type Monitor = 'starting' | 'running' | 'suspended' | 'unavailable'

export function AudioLevelMeter({ stream }: { stream: MediaStream }) {
  const meter = useRef<HTMLMeterElement>(null)
  const context = useRef<AudioContext | null>(null)
  const [monitor, setMonitor] = useState<Monitor>('starting')

  useEffect(() => {
    let active = true
    let frame = 0
    let audio: AudioContext | undefined
    let source: MediaStreamAudioSourceNode | undefined
    let analyser: AnalyserNode | undefined
    const report = (value: Monitor) => queueMicrotask(() => {
      if (active) setMonitor(value)
    })
    const onStateChange = () => report(audio?.state === 'running' ? 'running' : 'suspended')

    try {
      audio = new AudioContext()
      context.current = audio
      source = audio.createMediaStreamSource(stream)
      analyser = audio.createAnalyser()
      analyser.fftSize = 1024
      source.connect(analyser)

      const samples = new Float32Array(analyser.fftSize)
      const node = analyser
      const measure = () => {
        if (audio?.state === 'running' && meter.current) {
          node.getFloatTimeDomainData(samples)
          let squares = 0
          for (const sample of samples) squares += sample * sample
          meter.current.value = Math.min(100, Math.round(Math.sqrt(squares / samples.length) * 300))
        }
        frame = requestAnimationFrame(measure)
      }
      audio.addEventListener('statechange', onStateChange)
      onStateChange()
      if (audio.state !== 'running') void audio.resume().catch(() => report('suspended'))
      frame = requestAnimationFrame(measure)
    } catch {
      report('unavailable')
    }

    return () => {
      active = false
      cancelAnimationFrame(frame)
      audio?.removeEventListener('statechange', onStateChange)
      source?.disconnect()
      analyser?.disconnect()
      context.current = null
      if (audio && audio.state !== 'closed') void audio.close().catch(() => undefined)
    }
  }, [stream])

  return (
    <div className="grid gap-2 rounded-control border border-border bg-background p-3">
      <div className="flex flex-wrap justify-between gap-1 text-sm">
        <span id="microphone-level-label" className="font-medium">Mikrofon giriş seviyesi</span>
        <span className="text-xs text-muted-foreground">Konuşarak mikrofonunu test et.</span>
      </div>
      <meter
        ref={meter}
        min={0}
        max={100}
        aria-labelledby="microphone-level-label"
        aria-describedby="microphone-level-help"
        className="h-4 w-full [&::-webkit-meter-bar]:border-0 [&::-webkit-meter-bar]:bg-border [&::-webkit-meter-optimum-value]:bg-primary [&::-moz-meter-bar]:bg-primary"
      />
      <p id="microphone-level-help" className="text-xs text-muted-foreground">
        {monitor === 'unavailable' ? 'Bu tarayıcıda seviye ölçülemiyor. Mikrofon bağlantısı etkin.'
          : 'Gösterge giriş sinyalini gösterir. Sessizlik mikrofon arızası sayılmaz.'}
      </p>
      {monitor === 'suspended' && (
        <Button variant="outline" className="w-fit" onClick={() => {
          void context.current?.resume().catch(() => setMonitor('unavailable'))
        }}>
          Seviye Ölçümünü Başlat
        </Button>
      )}
    </div>
  )
}
