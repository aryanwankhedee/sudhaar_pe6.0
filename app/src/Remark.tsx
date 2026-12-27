import { useId, useRef, useState } from 'react'
import { langOf } from './translate'
import { completion } from './translate/suggest'
import { SudhaarMark } from './logo'
import { useT } from './store'

/**
 * The box an officer's remark is copied into. While it is typed, the rest of a well-known remark shows faintly after
 * the cursor. Tab or the right arrow accepts it, and so does a tap, as phones have no Tab key.
 */
export function RemarkBox({ id, value, rows, invalid, write }: { id: string; value: string; rows: number; invalid: boolean; write: (v: string) => void }) {
  const t = useT(), hint = useId(), box = useRef<HTMLTextAreaElement>(null)
  const [here, setHere] = useState(false), [atEnd, setAtEnd] = useState(true), [closed, setClosed] = useState<string>()
  const rest = here && atEnd && closed !== value ? completion(value) : ''
  const accept = () => {
    write(value + rest)
    requestAnimationFrame(() => { const b = box.current; b?.focus(); b?.setSelectionRange(b.value.length, b.value.length) })
  }
  const look = () => { const b = box.current; if (b) setAtEnd(b.selectionStart === b.value.length && b.selectionEnd === b.value.length) }
  return (
    <div className="ghost">
      <textarea ref={box} id={id} rows={rows} maxLength={600} value={value} aria-invalid={invalid} aria-describedby={hint} autoComplete="off" lang={langOf(value)}
        onChange={e => { write(e.target.value); setAtEnd(e.target.selectionStart === e.target.value.length) }} onSelect={look} onFocus={() => setHere(true)} onBlur={() => setHere(false)}
        onKeyDown={e => {
          if (!rest) return
          if ((e.key === 'Tab' && !e.shiftKey) || e.key === 'ArrowRight') { e.preventDefault(); accept() }
          else if (e.key === 'Escape') { e.stopPropagation(); setClosed(value) }
        }} />
      <div className="ghost-text" aria-hidden="true" lang={langOf(value)}><span>{value}</span>{rest
        ? <b onPointerDown={e => e.preventDefault()} onClick={accept}>{rest}<kbd><i>Tab</i><svg viewBox="0 0 16 16"><path d="M2 8h10M8.5 4l4 4-4 4" /></svg></kbd></b> : '\u200b'}</div>
      <SudhaarMark quiet />
      <span className="hide" id={hint} role="status">{rest && t(`Suggested: ${value}${rest} Press Tab to accept.`, `सूचना: ${value}${rest} स्वीकारण्यासाठी Tab दाबा.`)}</span>
    </div>
  )
}
