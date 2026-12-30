// Walks every journey in the built file at desktop and two phone sizes, measures text contrast, and saves a screenshot of each step.
// Usage: npm run build && npm run test:ui -- [output folder] [d, m or s for one size]     Set CHROME to your Chrome path if it is not found.
import { mkdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import puppeteer from 'puppeteer-core'
const b = await puppeteer.launch({ ...(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: 'chrome' }), args: ['--no-sandbox', '--allow-file-access-from-files'] })
const out = process.argv[2] ?? 'screenshots'; mkdirSync(out, { recursive: true })
const page = new URL('../dist/index.html', import.meta.url).href
const p = await b.newPage(); const errs = []
p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text())); p.on('request', r => { if (!/^(file|data|blob):/.test(r.url())) errs.push('network ' + r.url()) })
const wait = (ms = 120) => new Promise(r => setTimeout(r, ms))
const click = async sel => { await p.waitForSelector(sel, { timeout: 4000 }).catch(() => { throw Error('no ' + sel) }); await p.$eval(sel, e => e.click()); await wait() }
const type = async (sel, v) => { await p.waitForSelector(sel, { timeout: 4000 }); await p.type(sel, v) }
const text = async t => { const ok = await p.evaluate(t => { const e = [...document.querySelectorAll('main button')].find(x => x.textContent.includes(t)); e?.click(); return !!e }, t); if (!ok) throw Error('no button ' + t); await wait() }
const go = async r => { await click(`[data-section=${r}]`); await wait(100) }
const open = async ref => { await click('[data-section=home]'); if (!(await p.$('#mine'))) throw Error('no list'); await text(ref) }
/** Opens one application in the office queue. */
const queue = async ref => { await go('office'); await p.$eval('#find', e => e.select()); await type('#find', ref); await wait(150); const n = (await p.$$('[data-queue]')).length; if (n !== 1) throw Error(`${n} in the queue for ${ref}`); await click('[data-queue]') }
const has = async t => { if (!(await p.evaluate(t => document.querySelector('main').innerText.includes(t), t))) errs.push('expected text: ' + t) }
const lang = i => p.evaluate(i => document.querySelectorAll('.top .seg button')[i].click(), i).then(() => wait())
const day = back => new Date(Date.now() + back * 864e5).toISOString().slice(0, 10)
const date = (sel, back) => p.$eval(sel, (e, v) => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(e, v); e.dispatchEvent(new Event('input', { bubbles: true })) }, day(back))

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
  const shot = async (n, full = true) => { const over = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (over > 0) errs.push(`${tag} ${n} overflow ${over}`); for (const f of await p.evaluate(faint)) errs.push(`${tag} ${n} contrast ${f}`); if (full) await p.evaluate(() => scrollTo(0, 0)); await p.screenshot({ path: `${out}/${tag}-${n}.jpg`, type: 'jpeg', quality: 80, fullPage: full }) }
  const looks = async () => { for (let i = 0; i < 5; i++) await click('#look-yes') }
  const attach = async () => { const i = await p.waitForSelector('#file'); await i.uploadFile(file); await p.waitForSelector('.photo-check img'); await wait() }
  const confirm = async () => { await click('[id^=same-]'); await click('[id^=match-]'); await click('#resubmit') }
  await p.goto('about:blank'); await p.goto(page); await p.waitForSelector('.home'); await p.evaluate(() => document.fonts.ready)

  // 1. Opens with three examples. The answer builds up beside the remark: an unclear remark, checks before asking, an exact answer, certificate issued.
  if ((await p.$$('[data-case]')).length !== 3) errs.push('not three examples')
  await shot('01-home'); await click('#to-add'); await shot('01-add'); await type('#add-remark', 'Income proof ins'); await shot('01-home-complete', false); await p.$eval('#add-remark', e => e.select()); await p.keyboard.press('Backspace'); await wait(600); await click('#add-go'); await shot('02-home-error')
  await type('#add-remark', 'Bottom edge cut off. Send the full page.'); await wait(700); await has('Upload a copy that shows the full page'); await shot('03-home-clear'); await p.$eval('#add-remark', e => e.select()); await type('#add-remark', 'C07: Attachment needs correction'); await wait(700); await has('No advice is shown'); await shot('04-home-withheld')
  await p.$eval('#add-remark', e => e.select()); await type('#add-remark', 'date not vailed'); await type('#add-ref', 'TEST-0001'); await click('details.more summary'); await p.select('#add-desk', '1')
  await date('#add-applied', -18); await date('#add-returned', -2); await date('#add-need', 6); await type('#add-for', 'College admission'); await wait(700); await click('#live-found-0'); await shot('05-home-unclear'); await click('#add-go')
  await has('Application TEST-0001'); await has('a date on the document'); await has('My document was issued in an earlier year.'); await shot('08-unclear')
  await click('#to-slip'); await has('issued in an earlier year'); await shot('09-slip'); await open('TEST-0001')
  await click('#to-ask'); await shot('10-question'); await click('#send-question'); await click('#confirm-send'); await shot('11-waiting')
  await queue('TEST-0001'); await shot('12-office-question'); await click('#r-own'); await type('#r-words', 'Give proper proof'); await p.waitForSelector('#almost'); await shot('13-office-vague')
  await click('#r-document'); await p.select('#r-paper', 'other'); await type('#r-detail', 'Form 16 for 2025-26'); await p.waitForSelector('#clear'); await shot('14-office-clear'); await click('#send-reply'); await shot('15-office-sent')
  await open('TEST-0001'); await has('Form 16 for 2025-26'); await shot('16-exact-answer')
  await click('#to-correct'); await shot('17-attach'); await attach(); await shot('18-photo-look'); await click('#look-yes'); await click('#look-no'); await click('#look-yes'); await click('#look-yes'); await click('#look-no'); await has('Take the photo again'); if (await p.$('#resubmit')) errs.push('could confirm a photo the applicant rejected'); await shot('19-photo-again')
  await text('Look again'); await looks(); await shot('20-photo-good'); await confirm(); await shot('21-resubmitted')
  await queue('TEST-0001'); await click('#return-again'); await click('#r-full'); await shot('22-office-return'); await click('#send-reply')
  await open('TEST-0001'); await has('full page'); await shot('23-returned-again'); await click('#to-correct'); await attach(); await looks(); await confirm()
  await queue('TEST-0001'); await click('#accept'); await queue('TEST-0001'); await click('#accept'); await go('home'); await shot('24-list'); await text('TEST-0001'); await has('certificate is issued'); await shot('25-issued')
  await click('[data-nav=help]'); await has('First appeal'); await shot('26-help'); await go('home'); await click('[data-nav=how]'); await shot('27-how')

  // 2. A wrong entry in the form, in Marathi.
  await lang(1); await shot('28-how-mr'); await go('home'); await shot('29-home-mr'); await click('#to-add'); await type('#add-remark', 'नाव जुळत नाही.'); await p.select('#add-field', 'form_entry'); await type('#add-ref', 'TEST-0002'); await wait(700); await shot('30-home-typed-mr'); await click('#add-go'); await click('#found-0'); await shot('32-entry-mr')
  await click('#to-ask'); await click('#send-question'); await click('#confirm-send'); await queue('TEST-0002'); await click('#r-entry'); await type('#r-detail', 'अर्जदाराचे नाव'); await shot('33-office-mr'); await click('#send-reply')
  await open('TEST-0002'); await click('#to-correct'); await type('#fix-value', 'नमुना नाव'); await click('[id^=match-]'); await shot('34-fix-mr'); await click('#resubmit'); await shot('35-fixed-mr')

  // 3. Seva Kendra with a new applicant.
  await go('assisted'); await shot('36-kendra-mr'); await click('#kendra-new'); await shot('37-permission-mr'); await click('#consent-yes'); await type('#add-ref', 'TEST-0003'); await type('#add-remark', 'Talathi report pending'); await shot('38-kendra-form-mr'); await click('#add-go'); await has('अहवाल'); await shot('39-kendra-read-mr')
  await click('#send-question'); await click('#confirm-send'); await click('#to-alert'); await click('#sms-yes'); await click('#kendra-slip'); await shot('40-kendra-sms-mr'); await click('#clear-session'); await shot('41-kendra-cleared-mr')
  await queue('TEST-0003'); await click('#r-visit'); await type('#r-detail', 'मूळ शिधापत्रिका'); await click('#send-reply')
  await go('assisted'); await shot('42-kendra-texted-mr'); await click('#next-applicant'); await type('#kendra-ref', 'TEST-0003'); await click('#kendra-find'); await click('#consent-yes'); await has('मूळ शिधापत्रिका'); await shot('43-kendra-reply-mr')
  await lang(0)

  // 4. Example applications, including the wrong suggestion and its recovery.
  const add = async (ref, remark) => { await go('home'); await click('#to-add'); await type('#add-remark', remark); await type('#add-ref', ref); await wait(600); await click('#add-go') }
  await go('home'); await shot('44-examples')
  await add('TEST-0011', 'C01: Unreadable scan'); await shot('45-code'); await add('TEST-0012', 'Bottom edge cut off. Send the full page.'); await shot('46-clear')
  await add('TEST-0013', 'C07: Attachment needs correction'); await has('cannot verify'); await shot('48-withheld'); await add('TEST-0014', 'Bottom of 7/12 cut and not signed by talathi'); await has('Talathi’s signature'); await shot('46b-two-problems')
  await go('home'); await click('[data-case=unclear]'); await click('[data-read=mr]'); await shot('49a-read-mr'); await go('office'); await click('[data-queue=waiting]'); await shot('49b-office-mr', false); await click('[data-read=en]'); await shot('49c-office-en', false)
  await click('#r-own'); await type('#r-words', 'name mismatch'); await shot('49d-office-rough'); await click('#r-entry'); await type('#r-detail', 'Name'); await shot('49e-office-worded')
  await go('home'); await click('[data-case=seeded]'); await shot('49-wrong'); await text('This looks wrong'); await shot('50-reported')
  await go('console'); await click('#tab-incidents'); await shot('51-review'); await click('#i-review'); await click('#i-disable'); await click('#i-alert'); await click('#fix-keep'); await click('#i-correct'); await click('#i-retest'); await shot('52-retest-failed'); await click('#fix-ask'); await click('#i-correct'); await click('#i-retest'); await click('#i-approve'); await shot('53-closed'); await click('#i-see'); await has('withdrawn the wrong suggestion'); await shot('54-recovered')

  // 5. A repeated answer becomes a rule, and the next applicant with that remark does not have to ask.
  for (let i = 0; i < 6; i++) { await add(`TEST-010${i}`, 'not clear view.'); await click('#to-ask'); await click('#send-question'); await click('#confirm-send'); await queue(`TEST-010${i}`); await click('#r-readable'); await click('#send-reply') }
  await go('console'); await click('#tab-remarks'); await shot('55-remarks'); if (!(await p.$('#draft-rule'))) await click('[data-remark="not clear view"]'); await click('#draft-rule'); await click('#try-rule'); await has('60 of 60'); await shot('56-rule-tested'); if (!(await p.$eval('#approve-rule', e => e.disabled))) errs.push('a rule could be approved without a source')
  await type('#rule-source', 'Test circular 1'); await click('#approve-rule'); await has('is live'); await shot('57-rule-live')
  await go('home'); await click('#to-add'); await type('#add-remark', 'not clear view'); await type('#add-ref', 'TEST-0004'); await wait(500); await has('Upload a readable copy'); await click('#add-go'); await has('Upload a readable copy'); if (await p.$('#to-ask')) errs.push('learned rule still asks'); await shot('58-rule-used')
  await go('console'); await click('#tab-rules'); await shot('59-rules'); await click('#tab-checks'); await shot('60-checks'); await click('#tab-tests'); await shot('61-tests', false); await click('#real-set'); await shot('62-real', false); await click('#reader-set'); await shot('63-reader')

  // 6. Both sides at once, larger text and strong contrast.
  if (tag === 'd') {
    await go('together'); await p.$eval('.phone-body [data-section], .phone-body .brand', e => e.click()); await wait(); await shot('64-together', false)
    const phone = s => click('.phone-body ' + s), staff = s => click('.monitor-body ' + s)
    await phone('#to-add'); await type('.phone-body #add-remark', 'Sign not present'); await type('.phone-body #add-ref', 'TEST-0005'); await phone('#add-go'); await phone('#to-ask'); await phone('#send-question'); await phone('#confirm-send')
    await shot('65-together-sent', false); if (!(await p.$('.monitor-body #fresh'))) errs.push('the question did not arrive on the staff side'); await staff('#r-document'); await p.select('.monitor-body #r-paper', 'income_proof/Form 16'); await staff('#send-reply'); await wait(300); if (!(await p.$eval('.phone-body', e => e.innerText)).includes('Form 16')) errs.push('the reply did not reach the phone'); await shot('66-together-reply', false)
  }
  await go('home'); await click('#display'); await click('#size-130'); await click('#contrast'); await click('#display'); await shot('67-large-strong'); await go('office'); await shot('68-large-office', false); await go('home'); await text('TEST-0004'); await shot('69-large-application')
  await click('#reset'); if ((await p.$$('[data-case]')).length !== 3) errs.push('applications survived Clear'); await shot('70-cleared', false)
}
console.log(errs.length ? errs : 'no errors, no network requests, no overflow'); await b.close(); process.exit(errs.length ? 1 : 0)
