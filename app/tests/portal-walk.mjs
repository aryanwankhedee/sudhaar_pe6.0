// Walks the portal version: apply, get sent back, ask, correct and get the certificate, plus every page and the three examples.
// Usage: npm run build:portal && node tests/portal-walk.mjs [output folder] [d, m or s for one size]     Set CHROME to your Chrome path if it is not found.
import { mkdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import puppeteer from 'puppeteer-core'
const b = await puppeteer.launch({ ...(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: 'chrome' }), args: ['--no-sandbox', '--allow-file-access-from-files'] })
const out = process.argv[2] ?? 'screenshots'; mkdirSync(out, { recursive: true })
const page = new URL('../dist-portal/portal.html', import.meta.url).href
const p = await b.newPage(); const errs = []
p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text())); p.on('request', r => { if (!/^(file|data|blob):/.test(r.url())) errs.push('network ' + r.url()) })
const wait = (ms = 140) => new Promise(r => setTimeout(r, ms))
const click = async sel => { await p.waitForSelector(sel, { timeout: 4000 }).catch(() => { throw Error('no ' + sel) }); await p.$eval(sel, e => e.click()); await wait() }
const type = async (sel, v) => { await p.waitForSelector(sel, { timeout: 4000 }); await p.type(sel, v) }
const role = async r => { await click('#role'); await click(`[data-section=${r}]`); await wait(150); if (r === 'home') await nav('home') }
const nav = r => click(`header [data-nav=${r}]`)
const has = async t => { if (!(await p.evaluate(t => document.querySelector('main').innerText.includes(t), t))) errs.push('expected text: ' + t) }
const lang = i => p.evaluate(i => document.querySelectorAll('.top .seg button')[i].click(), i).then(() => wait())

/** Text that falls below 4.5 to 1 against the colour behind it (3 to 1 for large text). Disabled buttons are exempt. */
const faint = () => {
  const parse = c => { const m = c.match(/[\d.]+/g).map(Number); return m.length > 3 ? m : [...m, 1] }, lum = ([r, g, b]) => { const f = v => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b) }
  const over = (a, b) => a.slice(0, 3).map((v, i) => v * a[3] + b[i] * (1 - a[3])), out = new Set()
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  for (let n; (n = walk.nextNode());) {
    const e = n.parentElement, st = getComputedStyle(e), r = e.getBoundingClientRect()
    if (!n.data.trim() || !r.width || st.visibility === 'hidden' || e.closest('svg, script, style, :disabled, .hide, .skip, .slip-page, option')) continue
    const stack = []; for (let x = e; x; x = x.parentElement) { const c = parse(getComputedStyle(x).backgroundColor); if (c[3]) stack.push(c); if (c[3] === 1) break }
    const bg = stack.reverse().reduce((b, c) => over(c, b), [255, 255, 255]), fg = over(parse(st.color), bg), [hi, lo] = [lum(fg), lum(bg)].sort((a, b) => b - a), ratio = (hi + 0.05) / (lo + 0.05), px = parseFloat(st.fontSize), big = px >= 24 || (px >= 18.66 && +st.fontWeight >= 700)
    if (ratio < (big ? 3 : 4.5)) out.add(`${ratio.toFixed(2)} "${n.data.trim().slice(0, 30)}"`)
  }
  return [...out]
}

// A drawn page stands in for a scan. No real document is used.
await p.setContent(`<div style="width:1000px;height:1400px;padding:80px;background:#5b4a3c;box-sizing:border-box"><div style="background:#fbfaf4;height:1160px;padding:60px;box-sizing:border-box;transform:rotate(1.5deg);font:30px/2 sans-serif"><b>Drawn page</b>${'<br>Made for testing. Not a real document.'.repeat(15)}</div></div>`)
const file = join(tmpdir(), 'sample-page.png'); writeFileSync(file, await (await p.$('div')).screenshot())

for (const [w, h, tag] of [[1366, 768, 'd'], [390, 844, 'm'], [360, 740, 's']].filter(x => !process.argv[3] || x[2] === process.argv[3])) {
  await p.setViewport({ width: w, height: h, isMobile: tag !== 'd', hasTouch: tag !== 'd' })
  const shot = async (n, full = true) => { const over = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (over > 0) errs.push(`${tag} ${n} overflow ${over}`); for (const f of await p.evaluate(faint)) errs.push(`${tag} ${n} contrast ${f}`); if (full) await p.evaluate(() => scrollTo(0, 0)); await wait(300); await p.screenshot({ path: `${out}/${tag}-${n}.jpg`, type: 'jpeg', quality: 80, fullPage: full }) }
  await p.goto('about:blank'); await p.goto(page); await p.waitForSelector('.home'); await p.evaluate(() => document.fonts.ready); await wait(900)

  // 1. The portal: search, services, one service, tracking by number.
  await shot('01-home'); await type('#search', 'caste'); await wait(); if ((await p.$$('[data-service]')).length !== 1) errs.push('search did not narrow the list'); await click('[data-service=caste]'); await has('45 days'); await shot('02-other-service')
  await nav('services'); await shot('03-services'); await nav('home'); await click('#track-go'); await has('Enter your application number'); await type('#track', 'IC-999'); await click('#track-go'); await has('No application with that number'); await shot('04-track-missing'); await click('#track-add'); await has('Add an application')

  // 2. Apply. Empty parts are pointed out first.
  await nav('services'); await click('[data-service=income]'); await shot('05-income'); await click('#start-apply'); await click('#apply-send'); await has('Enter the name.'); await click('#fill'); await click('#f-sure'); await shot('06-apply'); await click('#apply-send'); await has('Application submitted'); await shot('07a-submitted'); await click('#submitted-done');
  await has('Your application is with the'); await shot('07-submitted'); const ref = await p.$eval('.which-app', e => e.textContent.match(/IC-2\d+/)[0])

  // 3. The tehsil office sends it back with an unclear remark, about one document.
  await role('office'); await type('#find', ref); await wait(200); await click('[data-queue]'); await has('Asha More'); await shot('08-office-new')
  await click('#return-again'); await p.select('#r-part', 'address_proof'); await click('#r-own'); await type('#r-words', 'Address proof not p'); await shot('09-office-remark'); await p.$eval('#r-words', e => e.select()); await type('#r-words', 'Address proof not proper'); await wait(300); await click('#send-reply')

  // 4. Sudhaar opens on that document, inside the same file.
  await role('home'); if (await p.$('.sudhaar-logo')) errs.push('the logo is on an ordinary page'); await nav('mine'); await shot('10-mine'); await click('[data-case^=own]'); if (!(await p.$('[data-part=address_proof] .sudhaar'))) errs.push('Sudhaar is not on the flagged document'); if (!(await p.$('.sudhaar > header .sudhaar-logo'))) errs.push('no logo on the Sudhaar panel'); if ((await p.$$('.part.sent-back')).length !== 1) errs.push('not exactly one flagged part'); await shot('11-file-returned'); 
  if (!(await p.$('[data-part=address_proof] #send-question'))) errs.push('the question is not inside the file'); if (await p.$('.look-once :checked')) errs.push('an observation is chosen in advance'); await click('#seems-found'); await shot('12-file-ask'); await click('#send-question'); await has('Reference Q-'); await shot('13-file-asked')

  // 5. The officer answers with one choice. The citizen corrects it in place and the certificate is issued.
  await role('office'); await type('#find', ref); await wait(200); await click('[data-queue]'); await click('#r-document'); await p.select('#r-paper', 'address_proof/Electricity bill'); await wait(200); await shot('14-office-reply'); await click('#send-reply')
  await role('home'); await nav('home'); await type('#track', ref.toLowerCase()); await click('#track-go'); await has('Electricity bill'); await shot('15-file-answer'); await click('#to-correct'); const i = await p.waitForSelector('#file'); await i.uploadFile(file); await p.waitForSelector('.photo-check img'); for (let n = 0; n < 5; n++) await click('#look-yes'); await click('[id^=same-]'); await click('[id^=match-]'); await shot('16-file-correct'); await click('#resubmit'); await shot('17-file-resubmitted')
  await role('office')
  for (let n = 0; n < 5; n++) { await p.$eval('#find', e => e.select()); await type('#find', ref); await wait(200); const q = await p.$('[data-queue]'); if (!q) break; await click('[data-queue]'); const a = await p.$('#accept'); if (!a) break; await click('#accept') }
  await role('home'); await nav('mine'); await click('[data-case^=own]'); await has('is issued'); await shot('18-file-issued')

  // 6. IC-104 as it opens: one press to the file, one press to send, no number typed. The officer asks for a full page.
  await click('.foot-links #reset').catch(() => {}); await role('home'); await click('[data-view=unclear]'); await click('#seems-fine'); await has('My copy looks clear to me.') ; await shot('20-ic104'); await click('#send-question'); await shot('21-ic104-sent')
  await role('office'); await click('#r-full'); await wait(200); await shot('22-ic104-office'); await click('#send-reply'); await role('home'); await nav('mine'); await click('[data-case=unclear]'); await shot('23-ic104-reply')
  const correct = async n => { await click('#to-correct'); await click('#pick-full'); await click('#resubmit'); await has('Tick each marked box'); await click('[id^=same-]'); await click('[id^=match-]'); await shot(n); await click('#resubmit'); await has('Application resubmitted'); await shot(n + '-done'); await click('#submitted-done'); if (await p.$('.over')) errs.push('the confirmation did not close'); await has('This is not an approval') }
  await correct('24-ic104-correct'); await shot('25-ic104-receipt')

  // 7. IC-105: wrong advice is reported, switched off, and the applicant finishes with the reviewer's reply.
  await nav('mine'); await click('[data-case=seeded]'); await shot('26-ic105'); await click('.btn.danger'); await has('Do not pay for anything'); await shot('27-ic105-reported')
  await role('console'); await click('#tab-incidents'); if (await p.$('#i-settle')) errs.push('a reply was offered before the advice was switched off'); await click('#i-review'); await click('#i-disable'); await click('#settle-replace_full_page'); await shot('28-ic105-review'); await click('#i-settle'); await has('The applicant has the right next step')
  await role('home'); await nav('home'); await click('[data-view=seeded]'); await has('You do not need to buy anything'); await has('The wrong suggestion was withdrawn'); await shot('29-ic105-reply'); await click('#to-correct'); await click('#pick-other'); await has('The officer asked for the same document'); if (await p.$('#resubmit')) errs.push('a wrong document can be sent after the review reply'); await shot('29b-ic105-wrong-document'); await click('#step-back'); await correct('30-ic105-correct'); await shot('31-ic105-receipt')

  // 8. IC-106: a standard code goes straight to the approved correction, without AI.
  await nav('mine'); await click('[data-case=code]'); await shot('32-ic106'); await correct('33-ic106-correct'); await nav('mine'); await shot('34-all-sent')

  // 9. Staff side, help and Marathi.
  await nav('help'); await shot('40-help'); await role('assisted'); await shot('41-kendra'); if (tag === 'd') { await role('together'); await shot('42-side-by-side', false) }
  await role('home'); await click('#reset'); await lang(1); await shot('50-home-mr'); await nav('services'); await shot('51-services-mr'); await click('[data-service=income]'); await click('#start-apply'); await click('#fill'); await shot('52-apply-mr'); await nav('mine'); await click('[data-case=unclear]'); await shot('53-file-mr'); await click('#role'); await shot('54-role-mr', false); await click('#role'); await lang(0)
}
await b.close()
if (errs.length) { console.log([...new Set(errs)].join('\n')); process.exit(1) }
console.log('portal walk passed')
