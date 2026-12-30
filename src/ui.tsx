import { useEffect, useState, type ReactNode } from 'react'
import { BottomSheet } from '@astryxdesign/core/BottomSheet'
import { Heading } from '@astryxdesign/core/Heading'
import { HStack } from '@astryxdesign/core/HStack'
import { IconButton } from '@astryxdesign/core/IconButton'
import { Icon } from '@astryxdesign/core/Icon'
import { TextInput } from '@astryxdesign/core/TextInput'
import { VStack } from '@astryxdesign/core/VStack'
import { clearNote, get, undo, useNote } from './store'
import { readNumber } from './logic'
import { byId } from './catalog'

export const L = (ar: string, en: string) => (get().lang === 'ar' ? ar : en)
export const DAYS = [['الأحد', 'Sunday', 'أحد', 'Sun'], ['الاثنين', 'Monday', 'اثنين', 'Mon'], ['الثلاثاء', 'Tuesday', 'ثلاثاء', 'Tue'], ['الأربعاء', 'Wednesday', 'أربعاء', 'Wed'], ['الخميس', 'Thursday', 'خميس', 'Thu'], ['الجمعة', 'Friday', 'جمعة', 'Fri'], ['السبت', 'Saturday', 'سبت', 'Sat']]
export const dayName = (d: number, short = false) => DAYS[d][(short ? 2 : 0) + (get().lang === 'ar' ? 0 : 1)]
export const exName = (item: { ex?: string; name?: string }) => {
  const x = item.ex ? byId.get(item.ex) : null
  return item.name || (x ? L(x.ar, x.en) : L('تمرين', 'Exercise'))
}
export const fmt = (n: number) => (Math.round(n * 100) / 100).toLocaleString('en-US')
export const shortDate = (key: string) => key.slice(8) + '/' + key.slice(5, 7)

/** A number field for a phone keyboard. It also takes Arabic digits, and tells an empty field from a wrong one. */
export function Num({ value, onChange, label, hidden, status, required, placeholder }: { value: number | null; onChange: (n: number | null) => void; label: string; hidden?: boolean; status?: string; required?: boolean; placeholder?: string }) {
  const [text, setText] = useState(value === null ? '' : String(value))
  useEffect(() => {
    setText((t) => (readNumber(t) === value ? t : value === null ? '' : String(value)))
  }, [value])
  const wrong = text.trim() !== '' && readNumber(text) === null
  return (
    <TextInput label={label} isLabelHidden={hidden} isRequired={required} value={text} inputMode="decimal" size="lg" placeholder={placeholder}
      status={status || wrong ? { type: 'error', message: status ?? L('رقم غير صحيح', 'Not a number') } : undefined}
      onChange={(t) => { setText(t); onChange(readNumber(t)) }} />
  )
}

export function Sheet({ open, close, title, children }: { open: boolean; close: () => void; title: string; children: ReactNode }) {
  return (
    <BottomSheet isOpen={open} onOpenChange={(o) => !o && close()} label={title} height="tall" padding={4}>
      <VStack gap={4}>
        <HStack justify="between" align="center">
          <Heading level={2}>{title}</Heading>
          <IconButton label={L('إغلاق', 'Close')} variant="ghost" icon={<Icon icon="close" />} onClick={close} />
        </HStack>
        {children}
      </VStack>
    </BottomSheet>
  )
}

/** After every change: what happened, and a way back. */
export function Snack() {
  const note = useNote()
  useEffect(() => {
    if (!note) return
    const id = setTimeout(clearNote, 5000)
    return () => clearTimeout(id)
  }, [note])
  if (!note) return null
  return <div className="snack" role="status"><span>{note.text}</span><button onClick={() => undo(note.part)}>{L('تراجع', 'Undo')}</button></div>
}
