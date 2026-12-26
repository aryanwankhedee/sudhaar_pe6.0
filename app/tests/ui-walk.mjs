// Walks every journey in the built file at desktop and phone size, and saves a screenshot of each step.
// Usage: npm run build && npm run test:ui -- [output folder] [d or m for one size]     Set CHROME to your Chrome path if it is not found.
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
const has = async t => { if (!(await p.evaluate(t => document.querySelector('main').innerText.includes(t), t))) errs.push('expected text: ' + t) }
const lang = i => p.evaluate(i => document.querySelectorAll('.top .seg button')[i].click(), i).then(() => wait())
const date = (sel, back) => p.$eval(sel, (e, v) => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(e, v); e.dispatchEvent(new Event('input', { bubbles: true })) }, new Date(Date.now() + back * 864e5).toISOString().slice(0, 10))

// A drawn page stands in for a scan. No real document is used.
await p.setContent('<div style="width:1000px;height:1400px;padding:80px;font:34px sans-serif;box-sizing:border-box;background:#fff"><h2>Sample document</h2><p>Drawn for testing. Not a real document.</p></div>')
const file = join(tmpdir(), 'sample-page.png'); writeFileSync(file, await (await p.$('div')).screenshot())

for (const [w, h, tag] of [[1366, 768, 'd'], [390, 844, 'm']].filter(x => !process.argv[3] || x[2] === process.argv[3])) {
  await p.setViewport({ width: w, height: h, isMobile: tag === 'm', hasTouch: tag === 'm' })
  const shot = async (n, full = true) => { const over = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (over > 0) errs.push(`${tag} ${n} overflow ${over}`); await p.screenshot({ path: `${out}/${tag}-${n}.jpg`, type: 'jpeg', quality: 80, fullPage: full }) }
  const attach = async () => { const i = await p.waitForSelector('#file'); await i.uploadFile(file); await p.waitForSelector('.file img'); await wait() }
  await p.goto('about:blank'); await p.goto(page); await p.waitForSelector('.home'); await p.evaluate(() => document.fonts.ready)

  // 1. Starts empty. Own application, unclear remark, office answers with an exact document, certificate issued.
  if (await p.$('#mine')) errs.push('applications listed before anything was entered')
  await shot('01-home'); await click('#add-go'); await shot('02-home-errors')
  await type('#add-ref', 'TEST-0001'); await type('#add-remark', 'Income proof is of old financial year.')
  await click('.add summary'); await p.select('#add-desk', '1'); await date('#add-applied', -18); await date('#add-returned', -2); await date('#add-need', 6); await type('#add-for', 'College admission')
  await shot('03-home-filled'); await click('#add-go'); await has('Application TEST-0001'); await shot('04-unclear')
  await click('#to-ask'); await has('financial year'); await shot('05-question'); await click('#send-question'); await click('#confirm-send'); await shot('06-waiting')
  await go('office'); await shot('07-office-question')
  await click('#r-own'); await type('.reply-form textarea', 'Give proper proof'); await has('This may not be clear'); await shot('08-office-vague')
  await click('#r-document'); await type('#r-detail', 'Form 16 for 2025-26'); await shot('09-office-document'); await click('#send-reply'); await shot('10-office-sent')
  await open('TEST-0001'); await has('Form 16 for 2025-26'); await shot('11-exact-answer')
  await click('#to-correct'); await attach(); await click('[id^=same-]'); await click('[id^=match-]'); await shot('12-attach'); await click('#resubmit'); await shot('13-resubmitted')
  await go('office'); await shot('14-office-check'); await click('#return-again'); await click('#r-full'); await shot('15-office-return'); await click('#send-reply')
  await open('TEST-0001'); await has('full page'); await shot('16-returned-again'); await click('#to-correct'); await attach(); await click('[id^=same-]'); await click('[id^=match-]'); await click('#resubmit')
  await go('office'); await click('#accept'); await click('#accept'); await go('home'); await shot('17-list'); await text('TEST-0001'); await has('certificate is issued'); await shot('18-issued')
  await text('All applications'); await click('.top nav button:nth-child(2)'); await has('First appeal'); await shot('19-help')

  // 2. A wrong entry in the form, in Marathi.
  await lang(1); await go('home'); await type('#add-ref', 'TEST-0002'); await p.select('#add-field', 'form_entry'); await type('#add-remark', 'नाव जुळत नाही.'); await shot('20-home-mr'); await click('#add-go'); await shot('21-entry-mr')
  await click('#to-ask'); await click('#send-question'); await click('#confirm-send'); await go('office'); await click('#r-entry'); await type('#r-detail', 'अर्जदाराचे नाव'); await shot('22-office-mr'); await click('#send-reply')
  await open('TEST-0002'); await click('#to-correct'); await type('#fix-value', 'नमुना नाव'); await click('[id^=match-]'); await shot('23-fix-mr'); await click('#resubmit'); await shot('24-fixed-mr')

  // 3. Seva Kendra with a new applicant.
  await go('assisted'); await shot('25-kendra-mr'); await click('#kendra-new'); await shot('26-permission-mr'); await click('#consent-yes'); await type('#add-ref', 'TEST-0003'); await type('#add-remark', 'Talathi report pending'); await shot('27-kendra-form-mr'); await click('#add-go'); await has('अहवाल'); await shot('28-kendra-read-mr')
  await click('#send-question'); await click('#confirm-send'); await click('#to-alert'); await click('#sms-yes'); await shot('29-kendra-sms-mr'); await click('#clear-session'); await shot('30-kendra-cleared-mr')
  await go('office'); await text('TEST-0003'); await click('#r-visit'); await type('#r-detail', 'मूळ शिधापत्रिका'); await click('#send-reply')
  await go('assisted'); await shot('31-kendra-texted-mr'); await click('#next-applicant'); await type('#kendra-ref', 'TEST-0003'); await click('#kendra-find'); await click('#consent-yes'); await has('मूळ शिधापत्रिका'); await shot('32-kendra-reply-mr')
  await lang(0)

  // 4. Example applications, including the wrong suggestion and its recovery.
  await click('#load-examples'); await shot('33-examples')
  await click('[data-case=code]'); await shot('34-code'); await go('home'); await click('[data-case=clear]'); await shot('35-clear'); await click('#to-correct'); await shot('36-example-pages'); await click('#pick-other'); await has('keeps the same proof type'); await text('Choose again'); await click('#pick-full')
  await go('home'); await click('[data-case=expired]'); await has('cannot verify'); await shot('37-withheld')
  await go('home'); await click('[data-case=seeded]'); await shot('38-wrong'); await text('This looks wrong'); await shot('39-reported')
  await go('console'); await shot('40-review'); await click('#i-review'); await click('#i-disable'); await click('#i-alert'); await click('#fix-keep'); await click('#i-correct'); await click('#i-retest'); await shot('41-retest-failed'); await click('#fix-ask'); await click('#i-correct'); await click('#i-retest'); await click('#i-approve'); await shot('42-closed'); await click('#i-see'); await has('withdrawn the wrong suggestion'); await shot('43-recovered')
  await go('console'); await click('#tab-rules'); await shot('44-rules'); await click('#tab-checks'); await shot('45-checks'); await click('#tab-tests'); await shot('46-tests', false)
  await go('home'); await click('#reset'); if (await p.$('#mine')) errs.push('applications survived Clear everything'); await shot('47-cleared', false)
}
console.log(errs.length ? errs : 'no errors, no network requests, no overflow'); await b.close(); process.exit(errs.length ? 1 : 0)
