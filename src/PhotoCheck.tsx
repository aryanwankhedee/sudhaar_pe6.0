import { useState } from 'react'
import type { Application } from './engine/types'
import { PagePicture, type PageKind } from './art'
import { useStore, useT } from './store'
import { Btn } from './ui'

/**
 * The applicant looks at their own photo, one part at a time, and says what they see.
 * Sudhaar only zooms and turns the picture. It does not judge the photo, read it or change its contents.
 */
const SPOTS = [
  { id: 'tl', x: 0, y: 0 }, { id: 'tr', x: 100, y: 0 }, { id: 'br', x: 100, y: 100 }, { id: 'bl', x: 0, y: 100 }, { id: 'text', x: 50, y: 45 },
] as const
type Spot = typeof SPOTS[number]['id']

export function PhotoCheck({ c, done }: { c: Application; done: (ok: boolean) => void }) {
  const { do: go } = useStore(), t = useT()
  const [at, setAt] = useState(0), [bad, setBad] = useState<Spot[]>([]), [turning, setTurning] = useState(false)
  const file = c.file!
  const ask: Record<Spot, string> = {
    tl: t('Can you see the top left corner of the paper?', 'कागदाचा वरचा डावा कोपरा दिसतो का?'), tr: t('Can you see the top right corner?', 'वरचा उजवा कोपरा दिसतो का?'),
    br: t('Can you see the bottom right corner?', 'खालचा उजवा कोपरा दिसतो का?'), bl: t('Can you see the bottom left corner?', 'खालचा डावा कोपरा दिसतो का?'),
    text: t('Can you read the small print here?', 'इथली बारीक अक्षरे वाचता येतात का?'),
  }
  const answer = (yes: boolean) => {
    const wrong = yes ? bad : [...bad, SPOTS[at].id]
    setBad(wrong); setAt(at + 1)
    if (at + 1 === SPOTS.length) done(!wrong.length)
  }
  const again = () => { setAt(0); setBad([]); done(false) }
  const turn = () => {
    setTurning(true)
    const img = new Image()
    img.onload = () => {
      const k = document.createElement('canvas'); k.width = img.naturalHeight; k.height = img.naturalWidth
      const g = k.getContext('2d')!; g.translate(k.width, 0); g.rotate(Math.PI / 2); g.drawImage(img, 0, 0)
      k.toBlob(b => { setTurning(false); if (b) go({ t: 'attach', id: c.id, file: { ...file, size: b.size, url: URL.createObjectURL(b) } }) }, 'image/jpeg', 0.92)
    }
    img.onerror = () => setTurning(false)
    img.src = file.url
  }
  const spot = SPOTS[at], finished = !spot
  return (
    <section className="photo-check" aria-label={t('Check your photo', 'तुमचा फोटो तपासा')}>
      <div className="lens">
        <img src={file.url} alt={spot ? t('Your photo, zoomed in', 'तुमचा फोटो, मोठा करून') : t('Your photo', 'तुमचा फोटो')} style={spot ? { transform: 'scale(2.6)', transformOrigin: `${spot.x}% ${spot.y}%` } : undefined} />
        {spot && <span className="map" aria-hidden="true"><i style={{ left: `${spot.x * 0.62}%`, top: `${spot.y * 0.62}%` }} /></span>}
      </div>
      <div className="ask" aria-live="polite">
        {!finished ? (
          <>
            <small>{t(`Look ${at + 1} of ${SPOTS.length}`, `${SPOTS.length} पैकी ${at + 1}`)}</small>
            <h3>{ask[spot.id]}</h3>
            <div className="choices" role="group"><button type="button" id="look-yes" onClick={() => answer(true)}>{t('Yes', 'हो')}</button><button type="button" id="look-no" onClick={() => answer(false)}>{t('No', 'नाही')}</button></div>
          </>
        ) : bad.length ? (
          <>
            <h3>{t('Take the photo again before you send it', 'पाठवण्यापूर्वी फोटो पुन्हा काढा')}</h3>
            <ul className="plain">
              {bad.some(b => b !== 'text') && <li>{t('Lay the paper flat and hold the phone straight above it, so all four corners are inside the picture.', 'कागद सपाट ठेवा आणि फोन सरळ वर धरा, म्हणजे चारही कोपरे फोटोत येतील.')}</li>}
              {bad.includes('text') && <li>{t('Use daylight, keep your shadow off the paper and hold still until the picture is sharp.', 'भरपूर उजेडात फोटो काढा, कागदावर सावली पडू देऊ नका आणि फोन स्थिर धरा.')}</li>}
            </ul>
            <div className="mini"><Btn kind="link" onClick={again}>{t('Look again', 'पुन्हा पाहा')}</Btn></div>
          </>
        ) : (
          <>
            <h3 className="good">{t('You saw all four corners and could read the text', 'तुम्हाला चारही कोपरे दिसले आणि मजकूर वाचता आला')}</h3>
            <div className="mini"><Btn kind="link" onClick={again}>{t('Look again', 'पुन्हा पाहा')}</Btn></div>
          </>
        )}
        <div className="mini"><button type="button" className="text-link" id="turn" disabled={turning} onClick={turn}>{t('Turn the photo', 'फोटो फिरवा')}</button></div>
        <p className="fine">{t('You decide. Sudhaar only zooms in. It does not read or judge the photo.', 'निर्णय तुमचा. सुधार फक्त फोटो मोठा करून दाखवते. तो वाचत किंवा तपासत नाही.')}</p>
      </div>
    </section>
  )
}

/** Shown before a file is chosen, so the first photo is more likely to be a good one. */
export function GoodAndBad() {
  const t = useT()
  const pages: [PageKind, string][] = [['cut', t('Cut off', 'कापलेले')], ['blurred', t('Blurred', 'अस्पष्ट')], ['dark', t('In shadow', 'सावलीत')], ['plain', t('Good', 'चांगले')]]
  return <ul className="good-bad" aria-label={t('What a good copy looks like', 'चांगली प्रत कशी दिसते')}>{pages.map(([k, l]) => <li key={k} className={k === 'plain' ? 'ok' : ''}><PagePicture kind={k} label={l} small /></li>)}</ul>
}
