import { useEffect, useRef, type FormEvent, type KeyboardEvent, type MouseEvent } from 'react'
import { deskName } from '../engine/cases'
import { useStore, useT } from '../store'
import { Btn } from '../ui'

/**
 * Sends a form without the browser's own submit, which a page shown inside another app may not be allowed to use.
 * Pressing the button and pressing Enter in a field both work, wherever the page is opened.
 */
export const sending = (send: () => void) => ({
  noValidate: true,
  onSubmit: (e: FormEvent) => e.preventDefault(),
  onClick: (e: MouseEvent) => { if (e.target instanceof Element && e.target.closest('button[type=submit]')) { e.preventDefault(); send() } },
  onKeyDown: (e: KeyboardEvent) => { if (e.key === 'Enter' && !e.nativeEvent.isComposing && e.target instanceof HTMLInputElement && e.target.type !== 'checkbox') { e.preventDefault(); send() } },
})

let press = 0
if (typeof document !== 'undefined') document.addEventListener('pointerdown', e => { press = e.clientY }, true)

/** Says that the application has gone, on top of whatever part of the page is in view. */
export function Submitted() {
  const { s, do: go, pane } = useStore(), t = useT(), box = useRef<HTMLDivElement>(null), c = s.sentNow ? s.cases[s.sentNow] : undefined
  const open = !!c && c.stage === 'resubmitted' && s.scenario === c.id && (s.route === 'application' || s.route === 'correct')
  useEffect(() => { if (open) { box.current?.querySelector('button')?.focus({ preventScroll: true }); box.current?.scrollIntoView({ block: 'nearest' }) } }, [open])
  if (!open) return null
  const close = () => go({ t: 'seen' })
  // Some viewers make the frame as tall as the page, so its middle can be off the screen. There it opens where the finger was.
  const tall = !pane && window.innerHeight > window.screen.height * 1.05
  return (
    <div className="over" style={tall ? { alignItems: 'start', paddingTop: Math.max(20, Math.min(press - 260, window.innerHeight - 420)) } : undefined}
      onClick={e => { if (e.target === e.currentTarget) close() }} onKeyDown={e => { if (e.key === 'Escape') close(); if (e.key === 'Tab') e.preventDefault() }}>
      <div className="submitted" role="alertdialog" aria-modal="true" aria-labelledby="submitted-title" aria-describedby="submitted-more" ref={box}>
        <svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="30" /><path d="M18 33l10 10 19-21" /></svg>
        <h2 id="submitted-title">{c.returns ? t('Application resubmitted', 'अर्ज पुन्हा सादर झाला') : t('Application submitted', 'अर्ज सादर झाला')}</h2>
        <div id="submitted-more">
          <p className="ref"><small>{t('Receipt number', 'पावती क्रमांक')}</small><strong>{c.receipt}</strong></p>
          <p>{t(`${c.ref} is now with the ${deskName(c).en} for review.`, `${c.ref} आता तपासणीसाठी गेला आहे: ${deskName(c).mr}.`)}</p>
        </div>
        <Btn id="submitted-done" onClick={close}>{t('Done', 'ठीक आहे')}</Btn>
      </div>
    </div>
  )
}
