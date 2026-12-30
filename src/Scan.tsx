import { useEffect, useRef, useState } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Text } from '@astryxdesign/core/Text'
import { TextInput } from '@astryxdesign/core/TextInput'
import { VStack } from '@astryxdesign/core/VStack'
import wasm from 'zxing-wasm/reader/zxing_reader.wasm?url'
import { L, Sheet } from './ui'

export interface Product { name: string; kcal: number; p: number; c: number; f: number; g: number }
/** Open Food Facts, a free database that people fill in (ODbL). Only the barcode is sent. */
export function product(d: { status?: number; product?: Record<string, unknown> }, arabic: boolean): Product | 'none' | 'empty' {
  const p = d.product
  if (!p || d.status === 0) return 'none'
  const n = (p.nutriments ?? {}) as Record<string, unknown>
  const num = (k: string) => { const v = Number(n[k]); return Number.isFinite(v) && v >= 0 ? v : null }
  const kcal = num('energy-kcal_100g') ?? (num('energy_100g') !== null ? num('energy_100g')! / 4.184 : null)
  if (kcal === null || kcal > 950) return 'empty'
  const text = (v: unknown) => (typeof v === 'string' ? v.trim().slice(0, 80) : '')
  const name = [arabic ? p.product_name_ar : p.product_name_en, p.product_name, p.product_name_en, p.product_name_ar, p.brands].map(text).find(Boolean) ?? ''
  const g = Number(p.serving_quantity)
  return { name, kcal: Math.round(kcal), p: num('proteins_100g') ?? 0, c: num('carbohydrates_100g') ?? 0, f: num('fat_100g') ?? 0, g: g > 0 && g <= 2000 ? g : 100 }
}

export function Scan({ close, found }: { close: () => void; found: (p: Product) => void }) {
  const video = useRef<HTMLVideoElement>(null)
  const [code, setCode] = useState('')
  const [say, setSay] = useState('')
  const busy = useRef(false)
  const look = async (text: string) => {
    const id = text.replace(/[٠-٩]/g, (c) => String(c.charCodeAt(0) - 0x660)).replace(/\D/g, '')
    if (!/^\d{8,14}$/.test(id)) return setSay(L('الباركود من 8 إلى 14 رقم', 'A barcode has 8 to 14 digits'))
    if (busy.current) return
    busy.current = true
    setSay(L('أبحث عن المنتج…', 'Looking it up…'))
    try {
      const r = await fetch(`https://world.openfoodfacts.org/api/v2/product/${id}.json?fields=product_name,product_name_ar,product_name_en,brands,nutriments,serving_quantity`)
      const p = r.ok || r.status === 404 ? product(await r.json(), document.documentElement.lang === 'ar') : null
      if (p === null) setSay(L('الخدمة مشغولة، حاول بعد شوي', 'The service is busy. Try again soon'))
      else if (p === 'none') setSay(L(`المنتج ${id} غير موجود. أضفه يدوياً من ملصقه.`, `${id} is not in the database. Add it from its label.`))
      else if (p === 'empty') setSay(L('المنتج موجود لكن بدون سعرات. أضفه يدوياً من ملصقه.', 'The product has no calories listed. Add it from its label.'))
      else return found({ ...p, name: p.name || id })
    } catch { setSay(L('ما فيه اتصال بالإنترنت', 'No internet connection')) }
    setTimeout(() => (busy.current = false), 2500)
  }
  const go = useRef(look)
  go.current = look
  useEffect(() => {
    let stream: MediaStream | null = null, stop = false, timer: ReturnType<typeof setTimeout>
    void (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 } } })
        if (stop || !video.current) return stream.getTracks().forEach((t) => t.stop())
        video.current.srcObject = stream
        await video.current.play()
        const { BarcodeDetector, prepareZXingModule } = await import('barcode-detector/ponyfill')
        prepareZXingModule({ overrides: { locateFile: (path: string, prefix: string) => (path.endsWith('.wasm') ? new URL(wasm, location.href).href : prefix + path) } })
        const reader = new BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e'] })
        const tick = async () => {
          if (stop) return
          if (!busy.current && video.current) { const [hit] = await reader.detect(video.current).catch(() => []); if (hit && !stop) void go.current(hit.rawValue) }
          timer = setTimeout(tick, 250)
        }
        void tick()
      } catch { if (!stop) setSay(L('ما أقدر أفتح الكاميرا. اسمح لها من إعدادات الجوال، أو اكتب الرقم.', 'The camera is not available. Allow it in the phone settings, or type the number.')) }
    })()
    return () => { stop = true; clearTimeout(timer); stream?.getTracks().forEach((t) => t.stop()) }
  }, [])
  return (
    <Sheet open close={close} title={L('صوّر الباركود', 'Scan the barcode')}>
      <VStack gap={3}>
        <div className="scan"><video ref={video} playsInline muted /><i /></div>
        <Text>{say || L('وجّه الكاميرا على الباركود', 'Point the camera at the barcode')}</Text>
        <TextInput size="lg" label={L('أو اكتب الرقم', 'Or type the number')} inputMode="numeric" value={code} onChange={setCode} />
        <Button isDisabled={!code.trim()} label={L('ابحث', 'Look up')} onClick={() => void look(code)} />
      </VStack>
    </Sheet>
  )
}
